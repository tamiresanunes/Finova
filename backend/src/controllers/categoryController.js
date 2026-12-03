import * as categoryService from '../services/categoryService.js'
import { validateCategory, validateCategoryFilter } from '../validators/categoryValidator.js'

/** GET /api/categories?type= → 200 [categorias] */
export async function list(req, res) {
  res.json(await categoryService.listCategories(req.userId, validateCategoryFilter(req.query)))
}

/** POST /api/categories → 201 categoria */
export async function create(req, res) {
  const data = validateCategory(req.body, { isNew: true })
  res.status(201).json(await categoryService.createCategory(req.userId, data))
}

/** PUT /api/categories/:id → 200 categoria */
export async function update(req, res) {
  const data = validateCategory(req.body, { isNew: false })
  res.json(await categoryService.updateCategory(req.userId, req.params.id, data))
}

/** DELETE /api/categories/:id → 204 */
export async function remove(req, res) {
  await categoryService.deleteCategory(req.userId, req.params.id)
  res.status(204).end()
}
