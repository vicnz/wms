/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2408715735')

    // add field
    collection.fields.addAt(
      6,
      new Field({
        help: '',
        hidden: false,
        id: 'bool1012845560',
        name: 'readonly',
        presentable: false,
        required: false,
        system: false,
        type: 'bool'
      })
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2408715735')

    // remove field
    collection.fields.removeById('bool1012845560')

    return app.save(collection)
  }
)
