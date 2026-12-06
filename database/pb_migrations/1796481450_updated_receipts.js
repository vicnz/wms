/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_1571142587')

    // remove field
    collection.fields.removeById('json1831371789')

    // remove field
    collection.fields.removeById('json578248144')

    // add field
    collection.fields.addAt(
      5,
      new Field({
        cascadeDelete: false,
        collectionId: 'pbc_3912360763',
        help: '',
        hidden: false,
        id: 'relation578248144',
        maxSelect: 10,
        minSelect: 0,
        name: 'bills',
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
      3,
      new Field({
        help: '',
        hidden: false,
        id: 'json1831371789',
        maxSize: 0,
        name: 'payment',
        presentable: false,
        required: false,
        system: false,
        type: 'json'
      })
    )

    // add field
    collection.fields.addAt(
      4,
      new Field({
        help: '',
        hidden: false,
        id: 'json578248144',
        maxSize: 0,
        name: 'bills',
        presentable: false,
        required: false,
        system: false,
        type: 'json'
      })
    )

    // remove field
    collection.fields.removeById('relation578248144')

    return app.save(collection)
  }
)
