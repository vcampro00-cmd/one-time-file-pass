# src/lib rules

- Read device certificates from the stored signed IPA by byte range and confirm status through Apple's signed OCSP answer; KravaSign has no API, and an unconfirmed answer must never display as active.
