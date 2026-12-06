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
          hidden: false,
          id: '_clone_odrj',
          name: 'created',
          onCreate: true,
          onUpdate: false,
          presentable: false,
          system: false,
          type: 'autodate'
        },
        {
          hidden: false,
          id: '_clone_xVmX',
          name: 'updated',
          onCreate: true,
          onUpdate: true,
          presentable: false,
          system: false,
          type: 'autodate'
        },
        {
          help: '',
          hidden: false,
          id: '_clone_yRyc',
          max: '',
          min: '',
          name: 'date',
          presentable: false,
          required: false,
          system: false,
          type: 'date'
        },
        {
          cascadeDelete: false,
          collectionId: 'pbc_2324088501',
          help: '',
          hidden: false,
          id: '_clone_rEZX',
          maxSelect: 0,
          minSelect: 0,
          name: 'account',
          presentable: false,
          required: false,
          system: false,
          type: 'relation'
        },
        {
          cascadeDelete: false,
          collectionId: 'pbc_231614380',
          help: '',
          hidden: false,
          id: '_clone_XIcs',
          maxSelect: 0,
          minSelect: 0,
          name: 'reading',
          presentable: false,
          required: false,
          system: false,
          type: 'relation'
        },
        {
          help: '',
          hidden: false,
          id: '_clone_r0KD',
          maxSize: 0,
          name: 'breakdown',
          presentable: false,
          required: false,
          system: false,
          type: 'json'
        },
        {
          help: '',
          hidden: false,
          id: '_clone_YdjD',
          max: '',
          min: '',
          name: 'due',
          presentable: false,
          required: false,
          system: false,
          type: 'date'
        },
        {
          help: '',
          hidden: false,
          id: 'json2392944706',
          maxSize: 1,
          name: 'amount',
          presentable: false,
          required: false,
          system: false,
          type: 'json'
        }
      ],
      id: 'pbc_3665851766',
      indexes: [],
      listRule: '@request.auth.id != ""',
      name: 'bills_unsettled',
      system: false,
      type: 'view',
      updateRule: null,
      viewQuery:
        'SELECT\n  bills.id,\n  bills.created,\n  bills.updated,\nbills.date,\nbills.account,\nbills.reading,\nbills.breakdown,\nbills.due,\n(bills.base_charge + bills.consumption_charge + bills.tax) as amount\n  -- include other bill columns you need\nFROM bills\nLEFT JOIN payments ON payments.bill = bills.id\nWHERE payments.id IS NULL',
      viewRule: '@request.auth.id != ""'
    })

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_3665851766')

    return app.delete(collection)
  }
)
