#!/bin/sh
# Put version 2 on its test link: the v2/ folder of the game's own site. Needs `aws login`.
# It writes only under v2/ in the bucket, so the live game at the top of the site is never touched.
#   sh tools/deploy.sh           test, build, upload
#   sh tools/deploy.sh --build   test and build only
set -e
cd "$(dirname "$0")/.."
R=ap-southeast-2
[ -f public/places/index.json ] || node tools/bake-places.cjs > /dev/null || { echo 'could not make the places'; exit 1; }
[ -f public/rites/index.json ] || node tools/bake-rites.cjs > /dev/null || { echo 'could not make the temples'; exit 1; }
[ -f public/insides/index.json ] || node tools/bake-insides.cjs > /dev/null || { echo 'could not make the rooms'; exit 1; }
npm test > /dev/null || { echo 'tests failed: run npm test'; exit 1; }
npm run build > /dev/null || { echo 'build failed: run npm run build'; exit 1; }
echo 'tested and built'
[ "$1" = --build ] && exit 0
out() { aws cloudformation describe-stacks --stack-name billing-sky-site --region $R --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
B=$(out Bucket); D=$(out DistributionId); U=$(out Url)
[ -n "$B" ] && [ -n "$D" ] || { echo 'site not found'; exit 1; }
KEEP='public, max-age=31536000, immutable'                      # names carry a hash, so they never change
NOW='public, max-age=0, s-maxage=31536000, must-revalidate'     # browsers check each time; the edge keeps it until the next deploy
up() { aws s3 cp dist/assets "s3://$B/v2/assets" --recursive --exclude '*' --include "*.$1" --content-type "$2" --cache-control "$KEEP" --region $R --only-show-errors; }
up js 'text/javascript; charset=utf-8'; up css 'text/css; charset=utf-8'; up woff2 font/woff2; up woff font/woff
for d in places models; do aws s3 cp "dist/$d" "s3://$B/v2/$d" --recursive --exclude '*.json' --exclude '*.webp' --content-type application/octet-stream --cache-control "$NOW" --region $R --only-show-errors; done
aws s3 cp dist/models "s3://$B/v2/models" --recursive --exclude '*' --include '*.webp' --content-type image/webp --cache-control "$NOW" --region $R --only-show-errors
for d in places rites insides; do aws s3 cp "dist/$d" "s3://$B/v2/$d" --recursive --exclude '*' --include '*.json' --content-type 'application/json; charset=utf-8' --cache-control "$NOW" --region $R --only-show-errors; done
aws s3 cp dist/voice "s3://$B/v2/voice" --recursive --exclude '*' --include '*.m4a' --content-type audio/mp4 --cache-control "$NOW" --region $R --only-show-errors
aws s3 cp dist/icons "s3://$B/v2/icons" --recursive --content-type image/png --cache-control "$NOW" --region $R --only-show-errors
aws s3 cp dist/manifest.webmanifest "s3://$B/v2/manifest.webmanifest" --content-type 'application/manifest+json' --cache-control "$NOW" --region $R --only-show-errors
aws s3 cp dist/files.json "s3://$B/v2/files.json" --content-type 'application/json; charset=utf-8' --cache-control "$NOW" --region $R --only-show-errors
aws s3 cp dist/licences.txt "s3://$B/v2/licences.txt" --content-type 'text/plain; charset=utf-8' --cache-control "$NOW" --region $R --only-show-errors
# the page goes last. CloudFront opens a default page only at the top of the site, so the page is also stored under the name "v2/"
for k in v2/index.html v2/; do
  aws s3api put-object --bucket "$B" --key "$k" --body dist/index.html --content-type 'text/html; charset=utf-8' --cache-control "$NOW" --region $R > /dev/null
done
# the offline helper goes after everything it lists; it checks each file, so it never keeps an old copy by mistake
aws s3 cp dist/sw.js "s3://$B/v2/sw.js" --content-type 'text/javascript; charset=utf-8' --cache-control "$NOW" --region $R --only-show-errors
T=$(mktemp); echo '<!doctype html><meta charset="utf-8"><title>Billing Sky 2</title><meta http-equiv="refresh" content="0;url=/v2/"><a href="/v2/">Billing Sky 2</a>' > "$T"   # the link without its last slash
aws s3api put-object --bucket "$B" --key v2 --body "$T" --content-type 'text/html; charset=utf-8' --cache-control "$NOW" --region $R > /dev/null
rm -f "$T"
aws cloudfront create-invalidation --distribution-id "$D" --paths /v2 '/v2/*' --query Invalidation.Id --output text > /dev/null
echo "online: ${U}v2/"
