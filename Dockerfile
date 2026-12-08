# Reuse the exact upstream image that successfully ran the profile workflow.
# Only the changed runtime sources need to be installed.
FROM ghcr.io/lowlighter/metrics:v3.34-beta@sha256:b8013996b12be3ea049fad2e18db6b31083575a197e43ed63a690a094b9164fb
COPY source/plugins/stargazers/index.mjs source/plugins/stargazers/history.mjs /metrics/source/plugins/stargazers/
COPY source/plugins/base/index.mjs source/plugins/base/repository-pages.mjs /metrics/source/plugins/base/
COPY source/plugins/base/queries/repositories.graphql source/plugins/base/queries/repository.graphql /metrics/source/plugins/base/queries/
COPY source/plugins/core/index.mjs /metrics/source/plugins/core/index.mjs
