import CategoryHeader from './CategoryHeader'
import FinishPicker from './FinishPicker'
import QuantityField from './QuantityField'

const InteriorPlusCategory = ({
  category,
  area,
  line,
  onUpdateArea,
  rooms,
  measurementMode,
  showSelectionError,
  finishError,
  mode = 'all',
  locale = 'fr',
}) => (
  <section className="overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-white shadow-sm">
    <CategoryHeader
      category={category}
      line={line}
      locale={locale}
      hint={mode === 'finishes'
        ? (locale === 'ar'
          ? 'خصص جدرانك وأسطحك بتشطيب دكوري فريد.'
          : 'Personnalisez vos murs et plafonds avec une finition décorative.')
        : (locale === 'ar'
          ? 'حدد المساحة أو عدد الغرف التي تريد تجديدها.'
          : 'Indiquez la surface ou le nombre de pièces à rénover.')}
    />
    <div className="space-y-6 p-4 sm:p-5">
      {mode !== 'quantities' && <FinishPicker
        category={category}
        area={area}
        onUpdateArea={onUpdateArea}
        rooms={rooms}
        measurementMode={measurementMode}
        error={finishError}
        locale={locale}
      />}
      {mode !== 'finishes' && <QuantityField
        category={category}
        area={area}
        onUpdateArea={onUpdateArea}
        showSelectionError={showSelectionError}
        locale={locale}
      />}
    </div>
  </section>
)

export default InteriorPlusCategory
