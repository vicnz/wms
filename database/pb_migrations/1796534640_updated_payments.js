/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_631030571')

    // update collection data
    unmarshal(
      {
        indexes: []
      },
      collection
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_631030571')

    // update collection data
    unmarshal(
      {
        indexes: ['CREATE UNIQUE INDEX `idx_5xkkeobd6n` ON `payments` (`transaction_ref`)']
      },
      collection
    )

    return app.save(collection)
  }
)
