/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_3017429457')

    // update field
    collection.fields.addAt(
      1,
      new Field({
        autogeneratePattern: '',
        help: '',
        hidden: false,
        id: 'text2828995436',
        max: 0,
        min: 0,
        name: 'serialno',
        pattern: '',
        presentable: true,
        primaryKey: false,
        required: false,
        system: false,
        type: 'text'
      })
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_3017429457')

    // update field
    collection.fields.addAt(
      1,
      new Field({
        autogeneratePattern: '',
        help: '',
        hidden: false,
        id: 'text2828995436',
        max: 0,
        min: 0,
        name: 'serialno',
        pattern: '',
        presentable: false,
        primaryKey: false,
        required: false,
        system: false,
        type: 'text'
      })
    )

    return app.save(collection)
  }
)
