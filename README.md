Software Engineering - GIU Cairo - Milestone 2
## Team
| Name | ID | Role in team |
|------|----|--------------|
| Ammar Karim Elashiry | 19011731 | Team leader |
| Rahaf Radwan Saleh | 19007337| Member |
| Ahmed Sherif Badr | 19008346 | Member |
| Adam Fady Mansour | 19003259 | Member |
| Adham Moamen Soliman Yehia | 19005649 | Member |
| Youssef Ramy Ahmed | 19002845 | Member |
| Abdelrahman Akram Badwy | 19006452 | Member |
| Joury Ahmed Dewan | 19003844 | Member |
| Reem Mohamed Ahmed  | 19005597 | Member |
| Ziad Mohamed Abdelhamied | 19004300 | Member |

## ERD
Editable diagram: [erd.drawio]([docs/erd.drawio](https://app.diagrams.net/#G1BNjXLNSbtMgjNMLrqFd_m7H26eZLBRTO#%7B%22pageId%22%3A%224NXpNhfLXi4b5UQ6lj7A%22%7D))
![ERD](docs/erd.png)
<img width="1502" height="774" alt="ERD biker app drawio" src="https://github.com/user-attachments/assets/997701ef-4139-4ba1-aeab-55b752e72f94" />

## Traceability: entities to user stories

| Entity | Justified by user stories |
|--------|---------------------------|
| users | RAC-01|
| bikes | RBK-03 |
| admins | AFB-03 |
| owners | OFB-01|
| payment_method | APY-01|
| trips | RTR-02 |
| reports | RFB-02 |



## Database
- DBMS: PostgreSQL <version>
- Database name: smart_bike_rental
- Scripts are in the ‘schema/‘ folder; run them in numeric order.

## Sprint 2 — Campus Map & Bike Discovery

Run `scema/04_sprint2_stations.pgsql` after scripts 01–03. It adds the `stations` table, links `bikes.station_id` to it, adds bike spec/condition columns (`bike_type`, `gear_count`, `condition`, `last_maintenance`) and seeds 5 stations + 6 extra bikes.

All endpoints require `Authorization: Bearer <token>` (from `/api/v1/auth/login`).

| Method | Endpoint | Story | Description |
|--------|----------|-------|-------------|
| GET | `/api/v1/stations/nearest?lat=&lng=&limit=&radius=` | RBK-01 | Nearest stations with ≥1 available bike, sorted by distance (Haversine). `limit` default 5, max 20; `radius` in km, optional. |
| GET | `/api/v1/stations/:stationId/bikes` | RBK-02 | Available bikes docked at a station. |
| GET | `/api/v1/bikes/:bikeId` | RBK-03 | Bike specifications, status, condition, station and owner. |

### Test cases
| Request | Expected |
|---------|----------|
| `GET /stations/nearest?lat=30.03&lng=31.493` | 200, stations sorted by `distanceKm`; Sports Complex & Student Dorms are NOT listed (no available bikes) |
| `GET /stations/nearest?lat=30.03&lng=31.493&limit=2&radius=0.5` | 200, at most 2 stations within 0.5 km |
| `GET /stations/nearest?lng=31.49` | 400, lat/lng required |
| `GET /stations/nearest?lat=100&lng=31` | 400, out of range |
| `GET /stations/nearest` without token | 401 |
| `GET /stations/3/bikes` (Library) | 200, only bike QR-BIKE-1007 (damaged 1008 hidden) |
| `GET /stations/4/bikes` (Sports Complex) | 200, `count: 0`, empty list |
| `GET /stations/99999/bikes` | 404 Station not found |
| `GET /stations/abc/bikes` | 400 |
| `GET /bikes/1` | 200, full details incl. `specifications`, `condition`, `station` |
| `GET /bikes/99999` | 404 Bike not found |
| `GET /bikes/0` | 400 |
