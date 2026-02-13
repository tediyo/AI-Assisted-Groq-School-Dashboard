'use client'

function ViewSwitcher({ value, onChange }) {
  const options = [
    { key: 'operational', label: 'Operational' },
    { key: 'analytical', label: 'Analytical' },
    { key: 'strategic', label: 'Strategic' },
  ]

  return (
    <div className="inline-flex rounded-lg border border-gray-300 bg-white p-1 text-sm shadow-sm">
      {options.map((opt) => {
        const active = value === opt.key
        return (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            className={[
              'px-4 py-2 rounded-md font-medium',
              active 
                ? 'bg-gray-900 text-white shadow-sm' 
                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
            ].join(' ')}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export default ViewSwitcher







