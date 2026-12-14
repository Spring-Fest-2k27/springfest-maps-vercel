# GIS data contract

This directory will contain validated GeoJSON imports for IIT Kharagpur and Spring Fest venues.

Prompt 4 adds a source-imported OSM extract at `data/geo/iitkgp-campus.geojson`. It contains actual OpenStreetMap building, road, path, green-space, water, sports, parking, campus-boundary, and point-of-interest features for the bounded IIT Kharagpur area. Every feature carries OSM attribution and `verificationStatus: source_imported`; a campus reviewer must promote features to verified before production publication.
