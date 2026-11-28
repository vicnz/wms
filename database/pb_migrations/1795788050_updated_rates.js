/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2408715735')

    // update collection data
    unmarshal(
      {
        indexes: ['CREATE UNIQUE INDEX `idx_myqubtfknf` ON `rates` (\n  `type`,\n  `category`\n)']
      },
      collection
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2408715735')

    // update collection data
    unmarshal(
      {
        indexes: []
      },
      collection
    )

    return app.save(collection)
  }
)
