/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_230277904')

    // update collection data
    unmarshal(
      {
        viewQuery:
          "WITH bill_amounts AS (\n  SELECT\n    b.id AS bill_id,\n  CAST(strftime('%Y', b.date) AS INTEGER) AS year,\nCAST(strftime('%m', b.date) AS INTEGER) AS month,\n    b.due,\n    COALESCE(\n      b.total_due,\n      COALESCE(b.base_charge, 0) + COALESCE(b.consumption_charge, 0) + COALESCE(b.tax, 0),\n      0\n    ) AS bill_total\n  FROM bills b\n  WHERE b.date IS NOT NULL AND b.date != ''\n),\nbill_paid AS (\n  SELECT\n    je.value AS bill_id,\n    COALESCE(SUM(p.amount), 0) AS paid_amount\n  FROM payments p\n  CROSS JOIN json_each(\n    CASE\n      WHEN p.bill IS NULL OR p.bill = '' THEN '[]'\n      WHEN substr(trim(p.bill), 1, 1) = '[' THEN p.bill\n      ELSE json_array(p.bill)\n    END\n  ) je\n  WHERE je.value IS NOT NULL AND je.value != ''\n  GROUP BY je.value\n),\nbill_status AS (\n  SELECT\n    ba.bill_id,\n    ba.year,\n    ba.month,\n    ba.due,\n    ba.bill_total,\n    COALESCE(bp.paid_amount, 0) AS paid_amount,\n    MAX(ba.bill_total - COALESCE(bp.paid_amount, 0), 0) AS balance_due\n  FROM bill_amounts ba\n  LEFT JOIN bill_paid bp ON bp.bill_id = ba.bill_id\n),\nmonthly_agg AS (\n  SELECT\n    year,\n    month,\n    COUNT(bill_id) AS total_bills,\n    ROUND(COALESCE(SUM(bill_total), 0), 2) AS total_billed,\n    ROUND(COALESCE(SUM(paid_amount), 0), 2) AS total_collected,\n    ROUND(COALESCE(SUM(balance_due), 0), 2) AS outstanding_balance,\n    CASE\n      WHEN COALESCE(SUM(bill_total), 0) = 0 THEN 0\n      ELSE ROUND((COALESCE(SUM(paid_amount), 0) * 100.0) / SUM(bill_total), 2)\n    END AS collection_rate_pct\n  FROM bill_status\n  GROUP BY year, month\n)\nSELECT\n  (year || '-' || month) AS id,\n   CAST(year AS INTEGER) AS year,\n   CAST(month AS INTEGER) AS month,\n  total_bills,\n  total_billed,\n  total_collected,\n  outstanding_balance,\n  collection_rate_pct,\n  ROUND(total_billed - LAG(total_billed) OVER (ORDER BY year ASC, month ASC), 2) AS billed_delta,\n  ROUND(total_collected - LAG(total_collected) OVER (ORDER BY year ASC, month ASC), 2) AS collected_delta,\n  ROUND(collection_rate_pct - LAG(collection_rate_pct) OVER (ORDER BY year ASC, month ASC), 2) AS collection_rate_delta_pts\nFROM monthly_agg\nORDER BY year DESC, month DESC"
      },
      collection
    )

    // remove field
    collection.fields.removeById('json3145888567')

    // remove field
    collection.fields.removeById('json2394296326')

    // add field
    collection.fields.addAt(
      1,
      new Field({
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
      })
    )

    // add field
    collection.fields.addAt(
      2,
      new Field({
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
      })
    )

    return app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('pbc_230277904')

    // update collection data
    unmarshal(
      {
        viewQuery:
          "WITH bill_amounts AS (\n  SELECT\n    b.id AS bill_id,\n  CAST(strftime('%Y', b.date) AS DECIMAL) AS year,\nCAST(strftime('%m', b.date) AS NUMERIC) AS month,\n    b.due,\n    COALESCE(\n      b.total_due,\n      COALESCE(b.base_charge, 0) + COALESCE(b.consumption_charge, 0) + COALESCE(b.tax, 0),\n      0\n    ) AS bill_total\n  FROM bills b\n  WHERE b.date IS NOT NULL AND b.date != ''\n),\nbill_paid AS (\n  SELECT\n    je.value AS bill_id,\n    COALESCE(SUM(p.amount), 0) AS paid_amount\n  FROM payments p\n  CROSS JOIN json_each(\n    CASE\n      WHEN p.bill IS NULL OR p.bill = '' THEN '[]'\n      WHEN substr(trim(p.bill), 1, 1) = '[' THEN p.bill\n      ELSE json_array(p.bill)\n    END\n  ) je\n  WHERE je.value IS NOT NULL AND je.value != ''\n  GROUP BY je.value\n),\nbill_status AS (\n  SELECT\n    ba.bill_id,\n    ba.year,\n    ba.month,\n    ba.due,\n    ba.bill_total,\n    COALESCE(bp.paid_amount, 0) AS paid_amount,\n    MAX(ba.bill_total - COALESCE(bp.paid_amount, 0), 0) AS balance_due\n  FROM bill_amounts ba\n  LEFT JOIN bill_paid bp ON bp.bill_id = ba.bill_id\n),\nmonthly_agg AS (\n  SELECT\n    year,\n    month,\n    COUNT(bill_id) AS total_bills,\n    ROUND(COALESCE(SUM(bill_total), 0), 2) AS total_billed,\n    ROUND(COALESCE(SUM(paid_amount), 0), 2) AS total_collected,\n    ROUND(COALESCE(SUM(balance_due), 0), 2) AS outstanding_balance,\n    CASE\n      WHEN COALESCE(SUM(bill_total), 0) = 0 THEN 0\n      ELSE ROUND((COALESCE(SUM(paid_amount), 0) * 100.0) / SUM(bill_total), 2)\n    END AS collection_rate_pct\n  FROM bill_status\n  GROUP BY year, month\n)\nSELECT\n  (year || '-' || month) AS id,\n  year,\n  month,\n  total_bills,\n  total_billed,\n  total_collected,\n  outstanding_balance,\n  collection_rate_pct,\n  ROUND(total_billed - LAG(total_billed) OVER (ORDER BY year ASC, month ASC), 2) AS billed_delta,\n  ROUND(total_collected - LAG(total_collected) OVER (ORDER BY year ASC, month ASC), 2) AS collected_delta,\n  ROUND(collection_rate_pct - LAG(collection_rate_pct) OVER (ORDER BY year ASC, month ASC), 2) AS collection_rate_delta_pts\nFROM monthly_agg\nORDER BY year DESC, month DESC"
      },
      collection
    )

    // add field
    collection.fields.addAt(
      1,
      new Field({
        help: '',
        hidden: false,
        id: 'json3145888567',
        maxSize: 1,
        name: 'year',
        presentable: false,
        required: false,
        system: false,
        type: 'json'
      })
    )

    // add field
    collection.fields.addAt(
      2,
      new Field({
        help: '',
        hidden: false,
        id: 'json2394296326',
        maxSize: 1,
        name: 'month',
        presentable: false,
        required: false,
        system: false,
        type: 'json'
      })
    )

    // remove field
    collection.fields.removeById('number3145888567')

    // remove field
    collection.fields.removeById('number2394296326')

    return app.save(collection)
  }
)
