# MediCare — Database Entity-Relationship Diagram

See [DATABASE_DESIGN.md](../DATABASE_DESIGN.md) for complete column definitions, check constraints, and partial unique indexes.

```mermaid
erDiagram
    users ||--o| doctors : "1-to-1"
    users ||--o| patients : "1-to-1"
    doctors ||--o{ appointments : "1-to-N"
    patients ||--o{ appointments : "1-to-N"
    appointments ||--o| prescriptions : "1-to-1"
    doctors ||--o{ prescriptions : "1-to-N"
    patients ||--o{ prescriptions : "1-to-N"
    prescriptions ||--o{ prescription_items : "1-to-N (cascade)"
    medicines ||--o{ prescription_items : "1-to-N"
    patients ||--o{ orders : "1-to-N"
    prescriptions ||--o{ orders : "0..1-to-N"
    orders ||--o{ order_items : "1-to-N (cascade)"
    medicines ||--o{ order_items : "1-to-N"
    patients ||--o{ lab_bookings : "1-to-N"
    lab_tests ||--o{ lab_bookings : "1-to-N"
    doctors ||--o{ lab_bookings : "0..1-to-N"
    appointments ||--o{ lab_bookings : "0..1-to-N"
    doctors ||--o{ reviews : "1-to-N"
    patients ||--o{ reviews : "1-to-N"
    appointments ||--o| reviews : "0..1-to-1"
```
