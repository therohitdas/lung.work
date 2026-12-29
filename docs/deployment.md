# Publishing lung.work

1. Run `npm ci`, `npm test`, the [reminder JVM tests](reminders.md), and `bash android/build.sh` with the update signing key. Check the Android version code increases for each distributed build. Run `npm run build` and serve dist/site over HTTP to test the site, full game and download.
2. Commit only the game, media, docs and build sources. Push the tested main branch to GitHub. Keep keys, SDKs, personal settings, old design studies and dist out of Git. The source download comes from `git archive HEAD`.
3. The host needs Python 3.9+ for static pages. The operator runs `bash scripts/deploy.sh` from a clean release checkout. LAB_HOST is the SSH alias of a Docker host with Git, Bash, Compose, an existing Traefik websecure entrypoint and external proxy network. The script checks the public repository and exact revision, fast-forwards a clean checkout, transfers only the signed APK, verifies its digest, builds the site, validates Compose and starts the versioned image. No signing key is transferred.
4. Verify the deployed revision at /revision.txt and check the public game, media and APK. Compare the downloaded APK byte for byte with the local build. The container health check covers the local release only. It does not validate DNS, edge caching or certificate issuance.

## Routing

Both lung.work and www.lung.work must reach the lab on ports 80 and 443. Traefik redirects HTTP to HTTPS and passes only these two TLS hostnames to the game container on the private proxy network. The container serves static files. The www hostname redirects to the primary domain. No database, game server, login service or exposed host port is needed.

Certbot uses webroot validation for both names, independent of the shared DNS resolver. The first start uses a temporary certificate and only serves the validation path until public issuance. A proxy must allow the validation path through during bootstrap. The certificate volume persists across releases. Renewal runs twice daily with an nginx reload after successful renewal. Check the container logs and certificate expiry if issuance fails. [Traefik Docker configuration](https://doc.traefik.io/traefik/reference/routing-configuration/other-providers/docker/) · [HTTP-01 redirects](https://letsencrypt.org/docs/challenge-types/)

For recovery, retain the last healthy image, the corresponding revision and APK and the certificates volume. After approval, set RELEASE to the prior SHA in the matching checkout and run `docker compose up -d --no-build --wait`. Verify the same public paths again.

## Cloudflare Web Analytics

Real user monitoring is enabled for lung.work in Cloudflare. The edge inserts the beacon into HTML. Keep HTML eligible for this transformation and preserve no-transform for downloads and other bytes. The CSP allows the Cloudflare beacon path and same-origin reporting. Do not add a second manual beacon.

After deployment, visit a public guide in a clean browser and follow its Play button. In the network panel, check for one successful beacon script load per page and a successful POST to /cdn-cgi/rum. Test through the public domain because the origin has no beacon. Check the privacy notice when changing what the site measures.
