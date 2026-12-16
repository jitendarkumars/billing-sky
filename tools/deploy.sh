#!/bin/sh
# Put Billing Sky online: build, test, upload the game page to S3 and refresh CloudFront; with --server, the room server too.
#   sh tools/deploy.sh                 build, run all three test suites, upload the page
#   sh tools/deploy.sh --server        the same, and redeploy the room server (server/aws/template.yaml) first
#   sh tools/deploy.sh --quick         skip the long game tests (the server and pilot tests still run)
# Needs `aws login`. Everything lives in the project's one Region. Only the game's own files are uploaded.
set -e
cd "$(dirname "$0")/.."
R=ap-southeast-2
SERVER=0; QUICK=0
for a in "$@"; do case "$a" in --server) SERVER=1 ;; --quick) QUICK=1 ;; *) echo "unknown option $a"; exit 1 ;; esac; done
out() { aws cloudformation describe-stacks --stack-name "$1" --region $R --query "Stacks[0].Outputs[?OutputKey=='$2'].OutputValue" --output text; }

node tools/build.js
echo '-- tests'
node tools/test-server.js > /dev/null || { echo 'server tests failed: run node tools/test-server.js'; exit 1; }
node tools/test-pilot.js > /dev/null || { echo 'pilot tests failed: run node tools/test-pilot.js'; exit 1; }
if [ $QUICK = 0 ]; then node tools/test.js > /dev/null || { echo 'game tests failed: run node tools/test.js'; exit 1; }; fi
echo 'tests passed'

if [ $SERVER = 1 ]; then
  echo '-- room server'
  A=$(aws sts get-caller-identity --query Account --output text)
  sh server/aws/package.sh
  T=$(mktemp)
  aws cloudformation package --template-file server/aws/template.yaml --s3-bucket billing-sky-deploy-$A-apse2 --region $R --output-template-file "$T" > /dev/null
  aws cloudformation deploy --template-file "$T" --stack-name billing-sky-mp --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --region $R --no-fail-on-empty-changeset
  rm -f "$T"
fi

echo '-- game page'
B=$(out billing-sky-site Bucket); D=$(out billing-sky-site DistributionId); U=$(out billing-sky-site Url)
NOW='public, max-age=0, s-maxage=31536000, must-revalidate'   # browsers check for a new version each time; the edge keeps it until the next deploy
Z=$(mktemp); gzip -9 -n -c index.html > "$Z"                    # stored gzipped: CloudFront only compresses files under 10 MB
aws s3 cp icons "s3://$B/icons" --recursive --exclude '*.jpg' --region $R --content-type image/png --cache-control 'public, max-age=86400' --only-show-errors
aws s3 cp icons/share.jpg "s3://$B/icons/share.jpg" --region $R --content-type image/jpeg --cache-control 'public, max-age=86400' --only-show-errors   # the picture a shared link shows
aws s3 cp manifest.webmanifest "s3://$B/manifest.webmanifest" --region $R --content-type application/manifest+json --cache-control "$NOW" --only-show-errors
aws s3 cp "$Z" "s3://$B/index.html" --region $R --content-type 'text/html; charset=utf-8' --content-encoding gzip --cache-control "$NOW" --only-show-errors
aws s3 cp sw.js "s3://$B/sw.js" --region $R --content-type 'text/javascript; charset=utf-8' --cache-control "$NOW" --only-show-errors   # last: it names the new page's cache
rm -f "$Z"
aws cloudfront create-invalidation --distribution-id "$D" --paths '/*' --query Invalidation.Id --output text > /dev/null
echo "online: $U  (build $(grep -o "billing-sky-[0-9a-f]*" sw.js | head -1 | cut -d- -f3); the edge refreshes within a few minutes)"
