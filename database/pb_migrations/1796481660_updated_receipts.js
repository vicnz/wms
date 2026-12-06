/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_1571142587')

    // add field
    collection.fields.addAt(
      3,
      new Field({
        autogeneratePattern: '',
        help: '',
        hidden: false,
        id: 'text1582905952',
        max: 0,
        min: 0,
        name: 'method',
        pattern: '',
        presentable: false,
        primaryKey: false,
        required: false,
        system: false,
        type: 'text'
      })
    )

    // add field
    collection.fields.addAt(
      4,
      new Field({
        autogeneratePattern: '',
        help: '',
        hidden: false,
        id: 'text1156222427',
        max: 0,
        min: 0,
        name: 'remarks',
        pattern: '',
        presentable: false,
        primaryKey: false,
        required: false,
        system: false,
        type: 'text'
      })
    )

    // add field
    collection.fields.addAt(
      5,
      new Field({
        autogeneratePattern: '',
        help: '',
        hidden: false,
        id: 'text4012608362',
        max: 0,
        min: 0,
        name: 'transaction_ref',
        pattern: '',
        presentable: false,
        primaryKey: false,
        required: false,
        system: false,
        type: 'text'
      })
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_1571142587')

    // remove field
    collection.fields.removeById('text1582905952')

    // remove field
    collection.fields.removeById('text1156222427')

    // remove field
    collection.fields.removeById('text4012608362')

    return app.save(collection)
  }
)
