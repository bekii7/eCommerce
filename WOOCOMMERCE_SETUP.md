# WordPress & WooCommerce Store Setup

Follow these steps to set up your product store on WordPress + WooCommerce and get the API credentials for your `.env` file.

---

## 1. Install WordPress & WooCommerce
- **Local**: Install **[LocalWP](https://localwp.com/)**, create a new site, and open **WP Admin**. *(Or use any hosted WordPress site with HTTPS).*
- In **WP Admin**, go to **Plugins → Add New**, search for **WooCommerce**, click **Install Now**, and then **Activate**.

---

## 2. Enable Pretty Permalinks (Required for the REST API)
1. Go to **Settings → Permalinks**.
2. Select **Post name** (any option other than **Plain**).
3. Click **Save Changes**.

---

## 3. Generate WooCommerce REST API Keys
1. Go to **WooCommerce → Settings → Advanced → REST API**.
2. Click **Add key**.
3. Fill in the fields:
   - **Description**: e.g. `eCommerce Store`
   - **User**: Select your Admin user
   - **Permissions**: **Read** (or **Read/Write**)
4. Click **Generate API key**.
5. Copy both keys immediately (the secret is only shown once):
   - **Consumer key** (`ck_...`)
   - **Consumer secret** (`cs_...`)

---

## 4. Add Categories, Tags, and Products
1. **Categories** (**Products → Categories**): Create your product categories (e.g., Clothing, Accessories, Electronics).
2. **Tags** (**Products → Tags**): Create these two tags so your homepage sections work:
   - `new` — for the **New Collection** section
   - `trending` — for the **Trending** section
3. **Products** (**Products → Add New**): For each product, set:
   - **Title** & **Description**
   - **Regular price**
   - **Product image** (and optional gallery images)
   - **Categories** & **Tags** (`new` / `trending` where applicable)
   - **Inventory** (stock status & stock quantity)
   - **Attributes** (e.g., Color, Size, if applicable)

---

## 5. Add the Credentials to `backend/.env`
Add your WordPress base URL and WooCommerce keys to `backend/.env`:

```env
PRODUCTDB=https://your-wordpress-site.com
CON_KEY=ck_your_consumer_key
CON_SECRET=cs_your_consumer_secret
```

> **Note**: For `PRODUCTDB`, use only the base WordPress URL (do **not** include `/wp-json/wc/v3`).
