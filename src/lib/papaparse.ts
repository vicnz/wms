import Papa from 'papaparse';

export function downloadJsonAsCsv(jsonData: Array<Record<string, any>>, filename = "export.csv") {
    if (!Array.isArray(jsonData) || jsonData.length === 0) {
        throw new Error("Expected a non-empty array of objects.");
    }

    // Convert JSON objects to CSV string
    const csv = Papa.unparse(jsonData, {
        quotes: true,      // Wrap fields in quotes when needed
        header: true,      // Include column headers from object keys
        skipEmptyLines: true,
    });

    // Add UTF-8 BOM so Excel opens special characters cleanly
    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);

    document.body.appendChild(link);
    link.click();

    // Clean up
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}