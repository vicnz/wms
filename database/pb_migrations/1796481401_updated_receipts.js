/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_1571142587')

    // add field
    collection.fields.addAt(
      6,
      new Field({
        cascadeDelete: false,
        collectionId: 'pbc_631030571',
        help: '',
        hidden: false,
        id: 'relation1708301106',
        maxSelect: 10,
        minSelect: 0,
        name: 'payments',
        presentable: false,
        required: false,
        system: false,
        type: 'relation'
      })
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_1571142587')

    // remove field
    collection.fields.removeById('relation1708301106')

    return app.save(collection)
  }
)
