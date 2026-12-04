/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('rates')

    const items = [
      {
        category: 'consumption',
        description: 'Water Rate Charge for water consumption',
        group: 'charges',
        id: '3kce03hmkd40gvu',
        type: 'institutional',
        readonly: true,
        values: [
          [1, 10.5],
          [5, 10.5],
          [10, 21],
          [15, 31.5],
          [20, 42],
          [25, 52.5],
          [30, 63],
          [35, 73.5],
          [40, 84],
          [45, 94.5],
          [50, 105]
        ]
      },
      {
        category: 'consumption',
        description: 'Water Charge rate for commercial type',
        group: 'charges',
        id: 'dvdgr0qjie5esci',
        type: 'commercial',
        readonly: true,
        values: [
          [1, 8],
          [5, 8],
          [10, 16],
          [15, 24],
          [20, 32],
          [25, 40],
          [30, 48],
          [35, 56],
          [40, 64],
          [45, 72],
          [50, 80]
        ]
      },
      {
        category: 'consumption',
        description: 'Water consumption charge rate cost',
        group: 'charges',
        id: 'jkj9j47xkm0ntfz',
        type: 'residential',
        readonly: true,
        values: [
          [5, 5],
          [10, 5],
          [15, 10],
          [20, 15],
          [25, 20],
          [30, 25],
          [35, 30],
          [40, 34],
          [45, 40],
          [50, 45],
          [55, 50]
        ]
      }
    ]

    for (const item of items) {
      try {
        const existing = app.findFirstRecordByData(collection, 'id', item.id)
        console.log(`Skipping "${item.id}": already exists (ID: ${existing.id})`)
        continue
      } catch (_) {
        // 2. Not found — safe to create
      }

      const record = new Record(collection)
      record.set('id', item.id)
      record.set('category', item.category)
      record.set('description', item.description)
      record.set('group', item.group)
      record.set('values', item.values)
      record.set('type', item.type)

      app.save(record)
    }
  },
  (app) => {
    // add down queries...
  }
)
