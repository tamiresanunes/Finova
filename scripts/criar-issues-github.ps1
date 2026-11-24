<#
.SYNOPSIS
  Cria no GitHub as labels, os milestones e as issues descritos em docs/backlog.

.DESCRIPTION
  Lê os arquivos docs/backlog/M*.md. Cada arquivo vira um milestone (título = cabeçalho "# ...")
  e cada seção "## CÓDIGO · Título" vira uma issue com o texto da seção como descrição.
  As labels vêm da linha "**Labels:**" de cada issue.

  Pode ser rodado mais de uma vez: labels são atualizadas e milestones/issues que já existem
  (mesmo título) são ignorados.

  Requisitos: GitHub CLI instalado e logado (gh auth login).

.EXAMPLE
  .\scripts\criar-issues-github.ps1 -DryRun     # só mostra o que seria criado
  .\scripts\criar-issues-github.ps1             # cria de verdade
#>
param(
  [string]$Repo = "tamiresanunes/Finova",
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$backlogDir = Join-Path $PSScriptRoot "..\docs\backlog"

# ---------- Labels ----------
$labels = [ordered]@{
  "frontend"          = @("1D76DB", "Camada: frontend")
  "backend"           = @("5319E7", "Camada: backend")
  "integração"        = @("0E8A16", "Camada: ligação frontend + backend")
  "infra"             = @("BFD4F2", "Infraestrutura, CI e deploy")
  "teste"             = @("C2E0C6", "Testes automatizados ou manuais")
  "docs"              = @("D4C5F9", "Documentação")
  "auth"              = @("6B3F45", "Área: autenticação")
  "design-system"     = @("B8797B", "Área: cores, tipografia e componentes")
  "dashboard"         = @("6B3F45", "Área: dashboard")
  "transações"        = @("6B3F45", "Área: transações")
  "metas"             = @("6B3F45", "Área: metas financeiras")
  "orçamento"         = @("6B3F45", "Área: orçamento mensal")
  "contas"            = @("6B3F45", "Área: contas a pagar e a receber")
  "alertas"           = @("6B3F45", "Área: alertas financeiros")
  "relatórios"        = @("6B3F45", "Área: relatórios")
  "insights"          = @("6B3F45", "Área: insights")
  "categorias"        = @("6B3F45", "Área: categorias")
  "prioridade: alta"  = @("D73A4A", "Bloqueia outras issues ou é central no MVP")
  "prioridade: média" = @("FBCA04", "Parte do MVP, não bloqueia outras")
  "prioridade: baixa" = @("0E8A16", "Complemento, pode ficar para o fim")
  "mock"              = @("E9E2D9", "Usa dados simulados")
  "novo-requisito"    = @("F9D0C4", "Requisito fora do PDF original")
}

# ---------- Leitura do backlog ----------
$milestones = @()
$issues = @()

foreach ($file in Get-ChildItem $backlogDir -Filter "M*.md" | Sort-Object Name) {
  $text = (Get-Content $file.FullName -Raw -Encoding UTF8) -replace "`r`n", "`n"
  $msTitle = ([regex]::Match($text, '(?m)^# (.+)$')).Groups[1].Value.Trim()
  $msDesc  = ([regex]::Match($text, '(?m)^Objetivo: (.+)$')).Groups[1].Value.Trim()
  $milestones += [pscustomobject]@{ Title = $msTitle; Description = $msDesc }

  # Cada issue começa em "## " e termina antes do próximo "\n---\n" ou do fim do arquivo
  $sections = [regex]::Matches($text, '(?ms)^## (.+?)\n(.*?)(?=\n---\n|\z)')
  foreach ($s in $sections) {
    $title = $s.Groups[1].Value.Trim()
    $body  = $s.Groups[2].Value.Trim()
    $labelLine = ([regex]::Match($body, '(?m)^- \*\*Labels:\*\*(.+)$')).Groups[1].Value
    $issueLabels = [regex]::Matches($labelLine, '`([^`]+)`') | ForEach-Object { $_.Groups[1].Value }
    foreach ($l in $issueLabels) {
      if (-not $labels.Contains($l)) { throw "Label desconhecida '$l' na issue '$title'" }
    }
    $body += "`n`n---`n_Fonte: ``docs/backlog/$($file.Name)``_"
    $issues += [pscustomobject]@{ Title = $title; Body = $body; Labels = $issueLabels; Milestone = $msTitle }
  }
}

Write-Host "Backlog lido: $($milestones.Count) milestones, $($issues.Count) issues, $($labels.Count) labels." -ForegroundColor Cyan

if ($DryRun) {
  foreach ($m in $milestones) {
    Write-Host "`n[$($m.Title)]" -ForegroundColor Yellow
    $issues | Where-Object Milestone -eq $m.Title | ForEach-Object {
      Write-Host ("  {0}  ->  {1}" -f $_.Title, ($_.Labels -join ", "))
    }
  }
  Write-Host "`nModo simulação: nada foi criado." -ForegroundColor Cyan
  return
}

# ---------- Verificações ----------
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  throw "GitHub CLI (gh) não encontrado. Instale com: winget install --id GitHub.cli"
}
gh auth status | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Faça login primeiro: gh auth login" }

# Arquivo temporário para passar textos com acentos e quebras de linha sem problemas
$tmp = New-TemporaryFile
function Write-Tmp([string]$content) {
  [System.IO.File]::WriteAllText($tmp.FullName, $content, (New-Object System.Text.UTF8Encoding $false))
}

# ---------- Labels ----------
Write-Host "`nCriando labels..." -ForegroundColor Cyan
foreach ($name in $labels.Keys) {
  gh label create $name --repo $Repo --color $labels[$name][0] --description $labels[$name][1] --force | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Falha ao criar a label '$name'" }
  Write-Host "  ok  $name"
}

# ---------- Milestones ----------
Write-Host "`nCriando milestones..." -ForegroundColor Cyan
$existingMs = gh api "repos/$Repo/milestones?state=all&per_page=100" --jq '.[].title'
foreach ($m in $milestones) {
  if ($existingMs -contains $m.Title) { Write-Host "  já existe  $($m.Title)"; continue }
  Write-Tmp (@{ title = $m.Title; description = $m.Description } | ConvertTo-Json -Compress)
  gh api "repos/$Repo/milestones" --method POST --input $tmp.FullName | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Falha ao criar o milestone '$($m.Title)'" }
  Write-Host "  ok  $($m.Title)"
}

# ---------- Issues ----------
Write-Host "`nCriando issues..." -ForegroundColor Cyan
$existingIssues = gh issue list --repo $Repo --state all --limit 1000 --json title --jq '.[].title'
$created = 0
foreach ($i in $issues) {
  if ($existingIssues -contains $i.Title) { Write-Host "  já existe  $($i.Title)"; continue }
  Write-Tmp $i.Body
  $url = gh issue create --repo $Repo --title $i.Title --body-file $tmp.FullName `
    --label ($i.Labels -join ",") --milestone $i.Milestone
  if ($LASTEXITCODE -ne 0) { throw "Falha ao criar a issue '$($i.Title)'" }
  Write-Host "  ok  $($i.Title)  $url"
  $created++
  Start-Sleep -Milliseconds 700   # evita o limite de criação de conteúdo do GitHub
}

Remove-Item $tmp.FullName -ErrorAction SilentlyContinue
Write-Host "`nConcluído: $created issues novas criadas em https://github.com/$Repo/issues" -ForegroundColor Green
