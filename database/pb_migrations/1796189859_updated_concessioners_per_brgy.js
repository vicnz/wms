/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_726787304')

    // update collection data
    unmarshal(
      {
        viewQuery:
          "WITH extracted AS (\n  SELECT\n    NULLIF(TRIM(json_extract(service_address, '$.brgy')), '') AS district\n  FROM accounts\n),\ndistrict_counts AS (\n  SELECT\n    COALESCE(district, 'Others') AS raw_group,\n    COUNT(*) AS cnt\n  FROM extracted\n  GROUP BY COALESCE(district, 'Others')\n),\nbucketed AS (\n  SELECT\n    CASE\n      WHEN raw_group = 'Others' OR cnt = 1 THEN 'Others'\n      ELSE raw_group\n    END AS district,\n    cnt\n  FROM district_counts\n)\nSELECT\n  CAST(ROW_NUMBER() OVER (ORDER BY SUM(cnt) DESC, district ASC) AS TEXT) AS id,\n  district,\n  SUM(cnt) AS total\nFROM bucketed\nGROUP BY district\nORDER BY total DESC, district ASC;"
      },
      collection
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_726787304')

    // update collection data
    unmarshal(
      {
        viewQuery:
          "WITH extracted AS (\n  SELECT\n    NULLIF(TRIM(json_extract(service_address, '$.brgy')), '') AS district\n  FROM accounts\n),\ndistrict_counts AS (\n  SELECT\n    COALESCE(district, 'others') AS raw_group,\n    COUNT(*) AS cnt\n  FROM extracted\n  GROUP BY COALESCE(district, 'others')\n),\nbucketed AS (\n  SELECT\n    CASE\n      WHEN raw_group = 'others' OR cnt = 1 THEN 'others'\n      ELSE raw_group\n    END AS district,\n    cnt\n  FROM district_counts\n)\nSELECT\n  CAST(ROW_NUMBER() OVER (ORDER BY SUM(cnt) DESC, district ASC) AS TEXT) AS id,\n  district,\n  SUM(cnt) AS total\nFROM bucketed\nGROUP BY district\nORDER BY total DESC, district ASC;"
      },
      collection
    )

    return app.save(collection)
  }
)
