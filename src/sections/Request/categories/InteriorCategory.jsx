import CategoryHeader from './CategoryHeader'
import FinishPicker from './FinishPicker'
import QuantityField from './QuantityField'

const InteriorCategory = ({
  category,
  area,
  line,
  onUpdateArea,
  showSelectionError,
  finishError,
  mode = 'all',
}) => (
  <section className="overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-white shadow-sm">
    <CategoryHeader
      category={category}
      line={line}
      hint={mode === 'finishes'
        ? 'Choisissez une finition pour vos murs intérieurs.'
        : 'Indiquez la surface ou le nombre de pièces à rénover.'}
    />
    <div className="space-y-6 p-4 sm:p-5">
      {mode !== 'quantities' && <FinishPicker
        category={category}
        area={area}
        onUpdateArea={onUpdateArea}
        error={finishError}
      />}
      {mode !== 'finishes' && <QuantityField
        category={category}
        area={area}
        onUpdateArea={onUpdateArea}
        showSelectionError={showSelectionError}
      />}
    </div>
  </section>
)

export default InteriorCategory
