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
          id: 'json834753671',
          maxSize: 1,
          name: 'district',
          presentable: false,
          required: false,
          system: false,
          type: 'json'
        },
        {
          help: '',
          hidden: false,
          id: 'json3257917790',
          maxSize: 1,
          name: 'total',
          presentable: false,
          required: false,
          system: false,
          type: 'json'
        }
      ],
      id: 'pbc_726787304',
      indexes: [],
      listRule: '@request.auth.id != ""',
      name: 'concessioners_per_brgy',
      system: false,
      type: 'view',
      updateRule: null,
      viewQuery:
        "WITH extracted AS (\n  SELECT\n    NULLIF(TRIM(json_extract(service_address, '$.brgy')), '') AS district\n  FROM accounts\n),\ndistrict_counts AS (\n  SELECT\n    COALESCE(district, 'others') AS raw_group,\n    COUNT(*) AS cnt\n  FROM extracted\n  GROUP BY COALESCE(district, 'others')\n),\nbucketed AS (\n  SELECT\n    CASE\n      WHEN raw_group = 'others' OR cnt = 1 THEN 'others'\n      ELSE raw_group\n    END AS district,\n    cnt\n  FROM district_counts\n)\nSELECT\n  CAST(ROW_NUMBER() OVER (ORDER BY SUM(cnt) DESC, district ASC) AS TEXT) AS id,\n  district,\n  SUM(cnt) AS total\nFROM bucketed\nGROUP BY district\nORDER BY total DESC, district ASC;",
      viewRule: '@request.auth.id != ""'
    })

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_726787304')

    return app.delete(collection)
  }
)
