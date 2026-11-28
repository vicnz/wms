/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2324088501')

    // add field
    collection.fields.addAt(
      3,
      new Field({
        cascadeDelete: false,
        collectionId: 'pbc_3251011402',
        help: '',
        hidden: false,
        id: 'relation2375276105',
        maxSelect: 0,
        minSelect: 0,
        name: 'user',
        presentable: false,
        required: false,
        system: false,
        type: 'relation'
      })
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2324088501')

    // remove field
    collection.fields.removeById('relation2375276105')

    return app.save(collection)
  }
)
