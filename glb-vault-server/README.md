# YM GLB Storage

Supabaseを使わず、Render Web Service + Persistent Disk + SQLiteでGLBを保存・配信する独立サーバーです。

## Features

- Browser file picker upload for individual GLB files
- Sequential, non-reused model numbers
- Immutable model versions (v001, v002, ...)
- GLB v2 header/length validation and SHA-256 checksum
- SQLite catalog stored on the persistent disk
- Raw GLB files stored unchanged on the persistent disk
- Admin-only upload/management; public read-only catalog and model URLs
- Pagination, search, category filters, 3D preview, URL copy
- No Supabase dependency

## Persistent storage

The Render disk is mounted at `/var/data`.

- `/var/data/catalog.sqlite`
- `/var/data/models/{modelNo}/{fileName}`
- `/var/data/tmp/`

All durable files are written under that mount path.

## Upload format

A model is named automatically, for example:

`furniture-00000001-v001.glb`

A new revision retains the model number and increments the version:

`furniture-00000001-v002.glb`

The public download URL has this shape:

`https://<service-host>/files/furniture-00000001-v001.glb`

Public catalog:
- `GET /api/public/models?page=0&limit=50`
- `GET /api/public/models/1`

## Render setup

The root `render.yaml` creates a new, separate web service and a 10 GB persistent disk. It does not change the existing `terminal-ym` static site.

Required secret:
- `ADMIN_PASSWORD`: set a unique password with at least 14 characters in Render.
- `SESSION_SECRET` is generated automatically by Render.

The selected plan is the smallest paid web-service plan. A persistent disk is not available on Render's free web-service plan. Current estimate from Render's published pricing:
- Web service: $7/month
- 10 GB SSD: $2.50/month
- Approximate total: $9.50/month, excluding bandwidth beyond included quota and taxes.

No paid service or disk is created by committing this source. The Render Blueprint must be reviewed and explicitly applied in the Dashboard to create the paid resources.

## Local development

Requires Node.js 22 or newer.

```bash
cd glb-vault-server
npm install
mkdir -p ./data
DATA_DIR=./data ADMIN_PASSWORD='use-a-long-local-password' SESSION_SECRET='replace-with-a-random-secret-value-at-least-32-chars' npm start
```

Then open http://localhost:10000.

## Important

This is a single-instance, disk-backed service. Render disk-backed services do not autoscale horizontally and deploys cause a short interruption. Keep the original GLB files in a separate local backup too. A 10 GB disk is only a starting capacity; it can be increased later but cannot be reduced.
