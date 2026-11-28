/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_631030571')

    // update field
    collection.fields.addAt(
      4,
      new Field({
        help: '',
        hidden: false,
        id: 'select1582905952',
        maxSelect: 0,
        name: 'method',
        presentable: false,
        required: false,
        system: false,
        type: 'select',
        values: ['e-wallet', 'over-the-counter', 'bank-transfer', 'credit-card', 'cheque', 'others']
      })
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_631030571')

    // update field
    collection.fields.addAt(
      4,
      new Field({
        help: '',
        hidden: false,
        id: 'select1582905952',
        maxSelect: 0,
        name: 'method',
        presentable: false,
        required: false,
        system: false,
        type: 'select',
        values: ['e-wallet', 'over-the-counter', 'bank-transfer', 'credit-card']
      })
    )

    return app.save(collection)
  }
)
