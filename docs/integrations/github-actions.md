# Deploy notifications and Face ID approval in GitHub Actions

> Get a push on your iPhone when a deploy finishes or fails, and approve production deploys with Face ID from your phone.

> **Before you start.** In your [desk2app dashboard](https://desk2app.digeo.nl/dashboard), choose **Add a system without a website**, give it a name, then **Create server key** and **Show pairing code**. Scan the code with the [desk2app app](https://apps.apple.com/app/desk2app/id6843775882) on your iPhone. Store the key as `DESK2APP_API_KEY` in your tool's secrets. Never paste it into a public workflow or repository.

Store the key as repository secret `DESK2APP_API_KEY`.

## The quickest way: the desk2app action

Use [desk2app/notify-action](https://github.com/desk2app/notify-action):

```yaml
- uses: desk2app/notify-action@v1
  if: failure()
  with:
    api-key: ${{ secrets.DESK2APP_API_KEY }}
    title: "Deploy failed: ${{ github.repository }}"
    body: "${{ github.ref_name }} · run ${{ github.run_number }}"
```

Approve a production deploy with Face ID before the next step runs:

```yaml
- uses: desk2app/notify-action@v1
  with:
    api-key: ${{ secrets.DESK2APP_API_KEY }}
    title: "Deploy ${{ github.ref_name }} to production?"
    approval: "true"
    approve-label: Deploy
    reject-label: Stop
- run: ./deploy.sh
```

Prefer plain curl? The examples below do the same without the action.

## Notify on failure

```yaml
- name: Notify on failure
  if: failure()
  run: |
    curl -sS -X POST https://desk2app.digeo.nl/v1/notifications \
      -H "Authorization: Bearer ${{ secrets.DESK2APP_API_KEY }}" \
      -H "Content-Type: application/json" \
      -d '{"title":"Deploy failed: ${{ github.repository }}","body":"${{ github.ref_name }} · run ${{ github.run_number }}","deepLink":"${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"}'
```

## Approve a production deploy from your phone

```yaml
- name: Ask for approval
  run: |
    ID=$(curl -sS -X POST https://desk2app.digeo.nl/v1/approvals \
      -H "Authorization: Bearer ${{ secrets.DESK2APP_API_KEY }}" -H "Content-Type: application/json" \
      -d '{"title":"Deploy ${{ github.ref_name }} to production?","actions":[{"id":"deploy","label":"Deploy"},{"id":"stop","label":"Stop","destructive":true}]}' | jq -r .id)
    for i in $(seq 1 60); do
      R=$(curl -sS https://desk2app.digeo.nl/v1/approvals/$ID -H "Authorization: Bearer ${{ secrets.DESK2APP_API_KEY }}")
      S=$(echo "$R" | jq -r .status)
      [ "$S" = "pending" ] && sleep 20 && continue
      [ "$(echo "$R" | jq -r .decision)" = "deploy" ] && exit 0 || exit 1
    done
    exit 1
```

The job waits up to 20 minutes for your decision, then stops.

More: [quickstart](/docs/quickstart) · [MCP server](/docs/mcp) · [all integrations](/integrations)
