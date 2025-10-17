# How to Import ZIP Codes from 2seasonsheating.com

The coverage map now includes a **Bulk Paste** feature that makes it easy to import ZIP codes from any source, including your website.

## Method 1: Using Bulk Paste (Recommended)

1. **Navigate to Service Areas**
   - Go to `/employee/service-areas` in your employee portal

2. **Open the Import Menu**
   - Click the **3-dot menu button** (⋮) next to the search bar
   - Select **"✍️ Bulk Paste"**

3. **Get ZIP Codes from Your Website**
   - Visit https://www.2seasonsheating.com/
   - Find the service area section
   - Copy all the ZIP codes (you can copy the entire section - the system will automatically extract 5-digit ZIP codes)

4. **Paste and Import**
   - Paste the copied text into the bulk paste modal
   - Click **"Add ZIP Codes"**
   - The system will:
     - Automatically extract all 5-digit ZIP codes
     - Skip duplicates
     - Add new ZIP codes to your service area
     - Show a success message with the count

## Method 2: Using CSV Import

1. **Create a CSV file** with the format:
   ```csv
   ZIP Code,City,State,County,Notes
   60601,Chicago,IL,Cook,Downtown
   60602,Chicago,IL,Cook,Loop
   ```

2. **Import the CSV**
   - Click the 3-dot menu (⋮)
   - Select **"📥 Import CSV"**
   - Choose your CSV file
   - Duplicates will be automatically skipped

## Method 3: Manual Entry

For individual ZIP codes:
1. Click **"+ Add ZIP Code"** button
2. Fill in the details
3. Click **"Add ZIP Code"**

## Features

✅ **Smart Extraction** - Automatically finds 5-digit ZIP codes in any text
✅ **Duplicate Detection** - Skips ZIP codes that already exist
✅ **Bulk Operations** - Add hundreds of ZIP codes at once
✅ **CSV Support** - Import/Export for data management
✅ **No Data Loss** - Imports add to existing data without deleting

## Notes

- ZIP codes are automatically validated (must be 5 digits)
- The bulk paste feature can handle any format - just paste the text!
- All import methods preserve existing ZIP codes
- You can export your current ZIP codes at any time for backup
