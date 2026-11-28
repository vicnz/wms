/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2324088501')

    // remove field
    collection.fields.removeById('relation3479234172')

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2324088501')

    // add field
    collection.fields.addAt(
      2,
      new Field({
        cascadeDelete: false,
        collectionId: '_pb_users_auth_',
        help: '',
        hidden: false,
        id: 'relation3479234172',
        maxSelect: 0,
        minSelect: 0,
        name: 'owner',
        presentable: false,
        required: false,
        system: false,
        type: 'relation'
      })
    )

    return app.save(collection)
  }
)
