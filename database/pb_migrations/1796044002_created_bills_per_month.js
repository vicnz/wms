/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = new Collection({
      createRule: null,
      deleteRule: null,
      fields: [
        {
          autogeneratePattern: '',
          help: '',
          hidden: false,
          id: 'text3208210256',
          max: 0,
          min: 0,
          name: 'id',
          pattern: '^[a-z0-9]+$',
          presentable: false,
          primaryKey: true,
          required: true,
          system: true,
          type: 'text'
        },
        {
          help: '',
          hidden: false,
          id: 'number3145888567',
          max: null,
          min: null,
          name: 'year',
          onlyInt: true,
          presentable: false,
          required: false,
          system: false,
          type: 'number'
        },
        {
          help: '',
          hidden: false,
          id: 'number2394296326',
          max: null,
          min: null,
          name: 'month',
          onlyInt: true,
          presentable: false,
          required: false,
          system: false,
          type: 'number'
        },
        {
          help: '',
          hidden: false,
          id: 'json2850781065',
          maxSize: 1,
          name: 'remaining',
          presentable: false,
          required: false,
          system: false,
          type: 'json'
        },
        {
          help: '',
          hidden: false,
          id: 'json2207660229',
          maxSize: 1,
          name: 'total_paid',
          presentable: false,
          required: false,
          system: false,
          type: 'json'
        }
      ],
      id: 'pbc_2112396584',
      indexes: [],
      listRule: '@request.auth.id != ""',
      name: 'bills_per_month',
      system: false,
      type: 'view',
      updateRule: null,
      viewQuery:
        "SELECT\n(ROW_NUMBER() OVER()) as id,\n  CAST(strftime('%Y', billing_date) AS INTEGER) AS year,\n  CAST(strftime('%m', billing_date) AS INTEGER) AS month,\n  SUM(remaining_bill_balance) AS remaining,\nSUM(total_paid_to_date) AS total_paid\nFROM bills_balance\nGROUP BY month\nORDER BY month;",
      viewRule: '@request.auth.id != ""'
    })

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_2112396584')

    return app.delete(collection)
  }
)
