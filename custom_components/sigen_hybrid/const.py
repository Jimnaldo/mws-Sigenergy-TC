"""Integration constants."""

DOMAIN = "sigen_hybrid"
VERSION = "0.2.16"

# Persisted region codes match the provider; APAC and AU/NZ are separate servers.
CLOUD_REGIONS = {
    "eu": "Europe (EU)",
    "us": "United States (US)",
    "apac": "Asia Pacific (APAC)",
    "aus": "Australia / New Zealand (AU/NZ)",
    "cn": "China (CN)",
}
DEFAULT_POLL_SECONDS = 45
LIVE_WRITES_READY = False
