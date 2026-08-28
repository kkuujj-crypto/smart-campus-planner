import { CATEGORY_LIST } from '../constants/categories'
import './CategoryLegend.css'

// 4대 카테고리(학과/동아리/취업/개인) 색상 구분을 보여주는 공통 범례
function CategoryLegend() {
  return (
    <div className="category-legend">
      {CATEGORY_LIST.map((category) => (
        <span key={category.key} className="category-legend__item">
          <span
            className="category-legend__dot"
            style={{ backgroundColor: category.color }}
          />
          {category.label}
        </span>
      ))}
    </div>
  )
}

export default CategoryLegend
