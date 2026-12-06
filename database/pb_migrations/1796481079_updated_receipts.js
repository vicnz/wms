/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_1571142587')

    // remove field
    collection.fields.removeById('json3402145452')

    // add field
    collection.fields.addAt(
      5,
      new Field({
        cascadeDelete: false,
        collectionId: 'pbc_2324088501',
        help: '',
        hidden: false,
        id: 'relation2100713124',
        maxSelect: 0,
        minSelect: 0,
        name: 'account',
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

    // add field
    collection.fields.addAt(
      5,
      new Field({
        help: '',
        hidden: false,
        id: 'json3402145452',
        maxSize: 0,
        name: 'accounts',
        presentable: false,
        required: false,
        system: false,
        type: 'json'
      })
    )

    // remove field
    collection.fields.removeById('relation2100713124')

    return app.save(collection)
  }
)
