--
-- PostgreSQL database dump
--

\restrict cwfhk7V0VWHdaGC3udbj8ovoHOHRaDwF8eLs0WI26MbihYVunMMOAoN0aajX22N

-- Dumped from database version 16.15 (Homebrew)
-- Dumped by pg_dump version 16.15 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: AppointmentStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."AppointmentStatus" AS ENUM (
    'CONFIRMED',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW'
);


ALTER TYPE public."AppointmentStatus" OWNER TO postgres;

--
-- Name: LabBookingStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."LabBookingStatus" AS ENUM (
    'BOOKED',
    'SAMPLE_COLLECTED',
    'REPORT_READY'
);


ALTER TYPE public."LabBookingStatus" OWNER TO postgres;

--
-- Name: OrderStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."OrderStatus" AS ENUM (
    'PENDING',
    'DELIVERED',
    'CANCELLED'
);


ALTER TYPE public."OrderStatus" OWNER TO postgres;

--
-- Name: Role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'DOCTOR',
    'PATIENT',
    'PHARMACIST'
);


ALTER TYPE public."Role" OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO postgres;

--
-- Name: appointments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.appointments (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    doctor_id integer NOT NULL,
    appointment_date date NOT NULL,
    slot_time character varying(10) NOT NULL,
    reason text NOT NULL,
    status public."AppointmentStatus" DEFAULT 'CONFIRMED'::public."AppointmentStatus" NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.appointments OWNER TO postgres;

--
-- Name: appointments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.appointments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.appointments_id_seq OWNER TO postgres;

--
-- Name: appointments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.appointments_id_seq OWNED BY public.appointments.id;


--
-- Name: doctors; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.doctors (
    id integer NOT NULL,
    user_id integer NOT NULL,
    specialization character varying(100) NOT NULL,
    qualifications character varying(255) NOT NULL,
    experience_years integer NOT NULL,
    consultation_fee numeric(10,2) NOT NULL,
    rating numeric(3,2) DEFAULT 4.5 NOT NULL,
    bio text DEFAULT ''::text NOT NULL,
    timings jsonb NOT NULL,
    is_available boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.doctors OWNER TO postgres;

--
-- Name: doctors_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.doctors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.doctors_id_seq OWNER TO postgres;

--
-- Name: doctors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.doctors_id_seq OWNED BY public.doctors.id;


--
-- Name: lab_bookings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lab_bookings (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    lab_test_id integer NOT NULL,
    doctor_id integer,
    appointment_id integer,
    booking_date date NOT NULL,
    status public."LabBookingStatus" DEFAULT 'BOOKED'::public."LabBookingStatus" NOT NULL,
    report_url text,
    report_notes text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.lab_bookings OWNER TO postgres;

--
-- Name: lab_bookings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lab_bookings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lab_bookings_id_seq OWNER TO postgres;

--
-- Name: lab_bookings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lab_bookings_id_seq OWNED BY public.lab_bookings.id;


--
-- Name: lab_tests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lab_tests (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    price numeric(10,2) NOT NULL,
    turnaround_hours integer NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.lab_tests OWNER TO postgres;

--
-- Name: lab_tests_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lab_tests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lab_tests_id_seq OWNER TO postgres;

--
-- Name: lab_tests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lab_tests_id_seq OWNED BY public.lab_tests.id;


--
-- Name: medicines; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.medicines (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    category character varying(80) NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    price numeric(10,2) NOT NULL,
    stock integer NOT NULL,
    expiry_date date NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT chk_medicines_price_non_negative CHECK ((price >= (0)::numeric)),
    CONSTRAINT chk_medicines_stock_non_negative CHECK ((stock >= 0))
);


ALTER TABLE public.medicines OWNER TO postgres;

--
-- Name: medicines_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.medicines_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.medicines_id_seq OWNER TO postgres;

--
-- Name: medicines_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.medicines_id_seq OWNED BY public.medicines.id;


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.order_items (
    id integer NOT NULL,
    order_id integer NOT NULL,
    medicine_id integer NOT NULL,
    quantity integer NOT NULL,
    unit_price numeric(10,2) NOT NULL,
    CONSTRAINT chk_order_items_qty_positive CHECK ((quantity >= 1))
);


ALTER TABLE public.order_items OWNER TO postgres;

--
-- Name: order_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.order_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.order_items_id_seq OWNER TO postgres;

--
-- Name: order_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.order_items_id_seq OWNED BY public.order_items.id;


--
-- Name: orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.orders (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    prescription_id integer,
    total_amount numeric(10,2) NOT NULL,
    status public."OrderStatus" DEFAULT 'PENDING'::public."OrderStatus" NOT NULL,
    shipping_address text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.orders OWNER TO postgres;

--
-- Name: orders_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.orders_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.orders_id_seq OWNER TO postgres;

--
-- Name: orders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.orders_id_seq OWNED BY public.orders.id;


--
-- Name: patients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.patients (
    id integer NOT NULL,
    user_id integer NOT NULL,
    age integer,
    gender character varying(20),
    blood_group character varying(10),
    address text,
    allergies text,
    emergency_contact character varying(20),
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.patients OWNER TO postgres;

--
-- Name: patients_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.patients_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.patients_id_seq OWNER TO postgres;

--
-- Name: patients_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.patients_id_seq OWNED BY public.patients.id;


--
-- Name: prescription_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.prescription_items (
    id integer NOT NULL,
    prescription_id integer NOT NULL,
    medicine_id integer NOT NULL,
    dose character varying(80) NOT NULL,
    frequency character varying(80) NOT NULL,
    duration character varying(80) NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    instructions text,
    CONSTRAINT chk_prescription_items_qty_positive CHECK ((quantity >= 1))
);


ALTER TABLE public.prescription_items OWNER TO postgres;

--
-- Name: prescription_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.prescription_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.prescription_items_id_seq OWNER TO postgres;

--
-- Name: prescription_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.prescription_items_id_seq OWNED BY public.prescription_items.id;


--
-- Name: prescriptions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.prescriptions (
    id integer NOT NULL,
    appointment_id integer NOT NULL,
    doctor_id integer NOT NULL,
    patient_id integer NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.prescriptions OWNER TO postgres;

--
-- Name: prescriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.prescriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.prescriptions_id_seq OWNER TO postgres;

--
-- Name: prescriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.prescriptions_id_seq OWNED BY public.prescriptions.id;


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reviews (
    id integer NOT NULL,
    doctor_id integer NOT NULL,
    patient_id integer NOT NULL,
    appointment_id integer,
    rating integer NOT NULL,
    comment text DEFAULT ''::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_reviews_rating_range CHECK (((rating >= 1) AND (rating <= 5)))
);


ALTER TABLE public.reviews OWNER TO postgres;

--
-- Name: reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reviews_id_seq OWNER TO postgres;

--
-- Name: reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.reviews_id_seq OWNED BY public.reviews.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    phone character varying(15) NOT NULL,
    role public."Role" NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: appointments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments ALTER COLUMN id SET DEFAULT nextval('public.appointments_id_seq'::regclass);


--
-- Name: doctors id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors ALTER COLUMN id SET DEFAULT nextval('public.doctors_id_seq'::regclass);


--
-- Name: lab_bookings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings ALTER COLUMN id SET DEFAULT nextval('public.lab_bookings_id_seq'::regclass);


--
-- Name: lab_tests id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_tests ALTER COLUMN id SET DEFAULT nextval('public.lab_tests_id_seq'::regclass);


--
-- Name: medicines id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicines ALTER COLUMN id SET DEFAULT nextval('public.medicines_id_seq'::regclass);


--
-- Name: order_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items ALTER COLUMN id SET DEFAULT nextval('public.order_items_id_seq'::regclass);


--
-- Name: orders id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders ALTER COLUMN id SET DEFAULT nextval('public.orders_id_seq'::regclass);


--
-- Name: patients id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients ALTER COLUMN id SET DEFAULT nextval('public.patients_id_seq'::regclass);


--
-- Name: prescription_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items ALTER COLUMN id SET DEFAULT nextval('public.prescription_items_id_seq'::regclass);


--
-- Name: prescriptions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions ALTER COLUMN id SET DEFAULT nextval('public.prescriptions_id_seq'::regclass);


--
-- Name: reviews id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews ALTER COLUMN id SET DEFAULT nextval('public.reviews_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
919330dc-8005-4f21-aaeb-8269acc84692	af5b3a9de49c3714282437048c75855305ae21e8076a080863ef6202d7df473c	2026-12-06 18:56:11.820127+05:30	20261206132438_init	\N	\N	2026-12-06 18:56:11.768168+05:30	1
\.


--
-- Data for Name: appointments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.appointments (id, patient_id, doctor_id, appointment_date, slot_time, reason, status, created_at, updated_at) FROM stdin;
17	9	7	2026-12-01	10:00	Mild chest tightness and palpitations	COMPLETED	2026-12-06 13:34:30.047	2026-12-06 13:34:30.047
18	9	11	2026-12-03	11:30	Seasonal fever and throat irritation	COMPLETED	2026-12-06 13:34:30.048	2026-12-06 13:34:30.048
19	10	7	2026-12-02	15:00	Routine hypertension follow-up	COMPLETED	2026-12-06 13:34:30.048	2026-12-06 13:34:30.048
20	11	10	2026-12-04	10:30	Knee pain after morning jog	COMPLETED	2026-12-06 13:34:30.048	2026-12-06 13:34:30.048
21	12	8	2026-12-05	16:00	Recurring skin rash on forearm	COMPLETED	2026-12-06 13:34:30.049	2026-12-06 13:34:30.049
22	13	12	2026-11-30	11:00	Frequent afternoon migraines	COMPLETED	2026-12-06 13:34:30.049	2026-12-06 13:34:30.049
23	14	9	2026-12-04	14:30	Pediatric vaccination inquiry	CANCELLED	2026-12-06 13:34:30.05	2026-12-06 13:34:30.05
24	11	11	2026-12-05	09:30	Annual general wellness check	NO_SHOW	2026-12-06 13:34:30.05	2026-12-06 13:34:30.05
25	10	7	2026-12-06	19:00	Follow-up ECG & blood pressure review	CONFIRMED	2026-12-06 13:34:30.051	2026-12-06 13:34:30.051
26	9	7	2026-12-06	19:30	Lipid profile review & chest checkup	CONFIRMED	2026-12-06 13:34:30.051	2026-12-06 13:34:30.051
27	13	7	2026-12-06	20:00	Resting heart rate evaluation	CONFIRMED	2026-12-06 13:34:30.051	2026-12-06 13:34:30.051
28	12	11	2026-12-06	19:00	Persistent mild fever for 2 days	CONFIRMED	2026-12-06 13:34:30.052	2026-12-06 13:34:30.052
29	9	8	2026-12-07	11:00	Allergic skin patch consultation	CONFIRMED	2026-12-06 13:34:30.052	2026-12-06 13:34:30.052
30	14	12	2026-12-07	11:30	Tension headache assessment	CONFIRMED	2026-12-06 13:34:30.053	2026-12-06 13:34:30.053
\.


--
-- Data for Name: doctors; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.doctors (id, user_id, specialization, qualifications, experience_years, consultation_fee, rating, bio, timings, is_available, created_at, updated_at) FROM stdin;
7	19	Cardiologist	MBBS, MD (Cardiology), DM	14	800.00	4.90	Senior Interventional Cardiologist specializing in preventive cardiology, hypertension, and heart failure management with 14+ years of clinical experience.	{"endTime": "21:30", "breakEnd": "14:30", "startTime": "09:00", "breakStart": "13:30", "workingDays": ["Mon", "Tue", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}	t	2026-12-06 13:34:30.018	2026-12-06 13:34:30.018
8	20	Dermatologist	MBBS, MD (Dermatology)	9	600.00	4.70	Clinical and cosmetic dermatologist treating chronic eczema, acne, skin allergies, and hair disorders using evidence-based therapies.	{"endTime": "20:30", "breakEnd": "15:00", "startTime": "10:00", "breakStart": "14:00", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}	t	2026-12-06 13:34:30.024	2026-12-06 13:34:30.024
9	21	Pediatrician	MBBS, MD (Pediatrics)	12	700.00	4.80	Compassionate pediatrician focused on child nutrition, immunization schedules, newborn care, and childhood respiratory infections.	{"endTime": "20:00", "breakEnd": "14:00", "startTime": "09:00", "breakStart": "13:00", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}	t	2026-12-06 13:34:30.025	2026-12-06 13:34:30.025
10	22	Orthopedic	MBBS, MS (Orthopedics)	11	900.00	4.60	Orthopedic surgeon experienced in sports injuries, joint preservation, arthroscopy, and spine rehabilitation.	{"endTime": "19:30", "breakEnd": "14:30", "startTime": "09:30", "breakStart": "13:30", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], "slotDurationMinutes": 30}	t	2026-12-06 13:34:30.027	2026-12-06 13:34:30.027
11	23	General Physician	MBBS, DNB (Family Medicine)	7	500.00	4.80	Primary care physician managing acute fevers, seasonal viral infections, diabetes, thyroid disorders, and preventive health checkups.	{"endTime": "21:00", "breakEnd": "14:00", "startTime": "08:30", "breakStart": "13:00", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}	t	2026-12-06 13:34:30.028	2026-12-06 13:34:30.028
12	24	Neurologist	MBBS, MD, DM (Neurology)	15	1000.00	4.90	Senior neurologist treating migraines, epilepsy, neuropathies, stroke recovery, and movement disorders.	{"endTime": "20:00", "breakEnd": "15:00", "startTime": "10:00", "breakStart": "14:00", "workingDays": ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}	t	2026-12-06 13:34:30.029	2026-12-06 13:34:30.029
\.


--
-- Data for Name: lab_bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lab_bookings (id, patient_id, lab_test_id, doctor_id, appointment_id, booking_date, status, report_url, report_notes, created_at, updated_at) FROM stdin;
6	9	8	7	17	2026-12-03	REPORT_READY	/reports/lipid-profile-priya.pdf	Total Cholesterol: 178 mg/dL (Normal), LDL: 96 mg/dL, HDL: 54 mg/dL, Triglycerides: 132 mg/dL. Healthy lipid balance.	2026-12-06 13:34:30.069	2026-12-06 13:34:30.069
7	9	7	11	18	2026-12-05	SAMPLE_COLLECTED	\N	\N	2026-12-06 13:34:30.07	2026-12-06 13:34:30.07
8	9	12	\N	\N	2026-12-07	BOOKED	\N	\N	2026-12-06 13:34:30.071	2026-12-06 13:34:30.071
9	10	9	\N	\N	2026-12-04	REPORT_READY	/reports/hba1c-aarav.pdf	HbA1c: 5.5% (Normal non-diabetic range < 5.7%).	2026-12-06 13:34:30.072	2026-12-06 13:34:30.072
10	11	10	\N	\N	2026-12-06	BOOKED	\N	\N	2026-12-06 13:34:30.072	2026-12-06 13:34:30.072
\.


--
-- Data for Name: lab_tests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lab_tests (id, name, description, price, turnaround_hours, is_active, created_at, updated_at) FROM stdin;
7	Complete Blood Count (CBC)	Evaluates RBC, WBC, hemoglobin, hematocrit, and platelet counts.	450.00	12	t	2026-12-06 13:34:30.067	2026-12-06 13:34:30.067
8	Lipid Profile	Measures total cholesterol, HDL, LDL, and triglycerides (12h fasting).	750.00	24	t	2026-12-06 13:34:30.067	2026-12-06 13:34:30.067
9	HbA1c (Glycated Hemoglobin)	3-month average blood glucose control indicator.	550.00	18	t	2026-12-06 13:34:30.068	2026-12-06 13:34:30.068
10	Liver Function Test (LFT)	Assesses SGOT, SGPT, bilirubin, albumin, and alkaline phosphatase.	850.00	24	t	2026-12-06 13:34:30.068	2026-12-06 13:34:30.068
11	Thyroid Profile (T3, T4, TSH)	Comprehensive thyroid hormone panel.	650.00	24	t	2026-12-06 13:34:30.068	2026-12-06 13:34:30.068
12	Vitamin D (25-Hydroxy)	Measures serum vitamin D deficiency or sufficiency.	1100.00	36	t	2026-12-06 13:34:30.069	2026-12-06 13:34:30.069
\.


--
-- Data for Name: medicines; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.medicines (id, name, category, description, price, stock, expiry_date, is_active, created_at, updated_at) FROM stdin;
17	Paracetamol 650mg	Analgesic	Fever reducer and mild-to-moderate pain reliever.	32.00	120	2027-12-06	t	2026-12-06 13:34:30.039	2026-12-06 13:34:30.039
18	Cetirizine 10mg	Antihistamine	Non-drowsy relief for seasonal allergies and rhinitis.	18.00	8	2027-08-03	t	2026-12-06 13:34:30.04	2026-12-06 13:34:30.04
19	Azithromycin 250mg	Antibiotic	Macrolide antibiotic for bacterial respiratory infections.	145.00	0	2027-10-02	t	2026-12-06 13:34:30.04	2026-12-06 13:34:30.04
20	Vitamin C 500mg Chewable	Supplement	Daily immunity support and antioxidant supplement.	45.00	85	2028-01-10	t	2026-12-06 13:34:30.041	2026-12-06 13:34:30.041
21	Omeprazole 20mg	Gastrointestinal	Proton pump inhibitor for acidity and GERD relief.	55.00	64	2027-09-12	t	2026-12-06 13:34:30.041	2026-12-06 13:34:30.041
22	Amoxicillin 500mg	Antibiotic	Broad-spectrum penicillin antibiotic.	95.00	42	2027-06-24	t	2026-12-06 13:34:30.042	2026-12-06 13:34:30.042
23	Atorvastatin 10mg	Cardiac	Cholesterol-lowering statin for cardiovascular protection.	110.00	54	2027-10-22	t	2026-12-06 13:34:30.042	2026-12-06 13:34:30.042
24	Metformin 500mg SR	Diabetes	Sustained-release blood glucose regulator.	68.00	90	2027-11-11	t	2026-12-06 13:34:30.042	2026-12-06 13:34:30.042
25	Pantoprazole 40mg	Gastrointestinal	Gastric acid reducer taken before breakfast.	72.00	48	2027-09-02	t	2026-12-06 13:34:30.043	2026-12-06 13:34:30.043
26	Ibuprofen 400mg	Analgesic	Anti-inflammatory pain reliever for joint and muscle pain.	38.00	75	2027-09-22	t	2026-12-06 13:34:30.043	2026-12-06 13:34:30.043
27	Dextromethorphan Cough Syrup	Respiratory	Dry cough suppressant syrup (100 ml).	115.00	5	2027-06-04	t	2026-12-06 13:34:30.044	2026-12-06 13:34:30.044
28	Vitamin D3 60000 IU	Supplement	Weekly cholecalciferol softgel for bone health.	160.00	36	2028-01-30	t	2026-12-06 13:34:30.044	2026-12-06 13:34:30.044
29	Amlodipine 5mg	Cardiac	Calcium channel blocker for blood pressure control.	62.00	70	2027-11-21	t	2026-12-06 13:34:30.045	2026-12-06 13:34:30.045
30	Losartan 50mg	Cardiac	ARB antihypertensive medication.	88.00	50	2027-10-12	t	2026-12-06 13:34:30.045	2026-12-06 13:34:30.045
31	Montelukast 10mg	Respiratory	Leukotriene receptor antagonist for asthma and allergic rhinitis.	125.00	30	2027-08-23	t	2026-12-06 13:34:30.045	2026-12-06 13:34:30.045
32	Cefixime 200mg (Expired Batch)	Antibiotic	Expired stock sample — blocked from patient ordering.	130.00	15	2026-10-22	t	2026-12-06 13:34:30.046	2026-12-06 13:34:30.046
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.order_items (id, order_id, medicine_id, quantity, unit_price) FROM stdin;
10	7	29	14	62.00
11	7	23	14	110.00
12	8	17	6	32.00
13	8	20	10	45.00
14	9	31	5	125.00
15	10	17	4	32.00
16	10	18	2	18.00
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.orders (id, patient_id, prescription_id, total_amount, status, shipping_address, created_at, updated_at) FROM stdin;
7	9	7	2408.00	DELIVERED	402 Emerald Heights, Indiranagar, Bengaluru	2026-12-06 13:34:30.061	2026-12-06 13:34:30.061
8	9	8	642.00	PENDING	402 Emerald Heights, Indiranagar, Bengaluru	2026-12-06 13:34:30.063	2026-12-06 13:34:30.063
9	10	\N	625.00	DELIVERED	12 Palm Grove, Bandra West, Mumbai	2026-12-06 13:34:30.064	2026-12-06 13:34:30.064
10	12	\N	164.00	PENDING	24 Jubilee Hills, Hyderabad	2026-12-06 13:34:30.065	2026-12-06 13:34:30.065
\.


--
-- Data for Name: patients; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.patients (id, user_id, age, gender, blood_group, address, allergies, emergency_contact, created_at, updated_at) FROM stdin;
9	25	28	Female	O+	402 Emerald Heights, Indiranagar, Bengaluru 560038	Penicillin (mild rash)	9876543219	2026-12-06 13:34:30.031	2026-12-06 13:34:30.031
10	26	34	Male	B+	12 Palm Grove, Bandra West, Mumbai 400050	None known	9876500099	2026-12-06 13:34:30.032	2026-12-06 13:34:30.032
11	27	45	Male	A+	78 Green Park, South Delhi 110016	Sulfa drugs	9876500088	2026-12-06 13:34:30.033	2026-12-06 13:34:30.033
12	28	31	Female	AB+	24 Jubilee Hills, Hyderabad 500033	Dust mites	9876500077	2026-12-06 13:34:30.035	2026-12-06 13:34:30.035
13	29	52	Male	O-	9 Koregaon Park, Pune 411001	None known	9876500066	2026-12-06 13:34:30.036	2026-12-06 13:34:30.036
14	30	25	Female	B-	55 Salt Lake Sector V, Kolkata 700091	Aspirin	9876500055	2026-12-06 13:34:30.037	2026-12-06 13:34:30.037
\.


--
-- Data for Name: prescription_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.prescription_items (id, prescription_id, medicine_id, dose, frequency, duration, quantity, instructions) FROM stdin;
12	7	29	5 mg	Once daily (morning)	14 days	14	Take after breakfast
13	7	23	10 mg	Once at night	14 days	14	Take before sleep
14	8	17	1 tablet (650mg)	Twice daily	3 days	6	After meals
15	8	18	1 tablet (10mg)	Once at night	5 days	5	May cause mild drowsiness
16	8	20	1 tablet	Once daily	10 days	10	Chewable after lunch
17	9	29	5 mg	Once daily	30 days	30	\N
18	9	21	20 mg	Once before breakfast	15 days	15	\N
19	10	26	400 mg	Twice daily	5 days	10	Take strictly after food
20	10	21	20 mg	Once daily	5 days	5	\N
\.


--
-- Data for Name: prescriptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.prescriptions (id, appointment_id, doctor_id, patient_id, notes, created_at, updated_at) FROM stdin;
7	17	7	9	Monitor blood pressure twice daily. Reduce sodium intake and review after 7 days.	2026-12-06 13:34:30.053	2026-12-06 13:34:30.053
8	18	11	9	Drink warm water and rest. Review if fever persists beyond 3 days.	2026-12-06 13:34:30.056	2026-12-06 13:34:30.056
9	19	7	10	Continue regular morning walks (30 mins). Avoid excessive caffeine.	2026-12-06 13:34:30.058	2026-12-06 13:34:30.058
10	20	10	11	Apply ice pack for 15 minutes twice daily. Avoid high-impact running for 1 week.	2026-12-06 13:34:30.059	2026-12-06 13:34:30.059
\.


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.reviews (id, doctor_id, patient_id, appointment_id, rating, comment, created_at) FROM stdin;
13	7	9	17	5	Dr. Rao listened patiently, explained my ECG clearly, and gave practical lifestyle advice.	2026-12-06 13:34:30.073
14	7	10	19	5	Very punctual and thorough cardiac consultation. Highly recommend.	2026-12-06 13:34:30.073
15	11	9	18	5	Quick diagnosis and clear digital prescription. Felt better within two days.	2026-12-06 13:34:30.073
16	10	11	20	4	Helpful physiotherapy guidance for my knee strain without pushing unnecessary scans.	2026-12-06 13:34:30.073
17	8	12	21	5	Gentle approach and clear explanation of skin allergy triggers.	2026-12-06 13:34:30.073
18	12	13	22	5	Accurate migraine evaluation and preventive plan that really helped.	2026-12-06 13:34:30.073
19	9	10	\N	5	Wonderful pediatrician, very reassuring with children.	2026-12-06 13:34:30.073
20	9	12	\N	5	Detailed guidance and zero wait time.	2026-12-06 13:34:30.073
21	8	11	\N	4	Clear treatment plan and follow-up instructions.	2026-12-06 13:34:30.073
22	10	13	\N	5	Very knowledgeable orthopedic specialist.	2026-12-06 13:34:30.073
23	11	14	\N	5	Warm and attentive general physician.	2026-12-06 13:34:30.073
24	12	9	\N	5	Excellent neurological assessment and clear communication.	2026-12-06 13:34:30.073
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, name, email, password_hash, phone, role, is_active, created_at, updated_at) FROM stdin;
17	Vikram Deshmukh	admin@medicare.in	$2a$10$6hNO04PSVIBHFQTF3VPFKu/rwIDZz86vPtfoqPgCi56DaHllh2q2W	9820011223	ADMIN	t	2026-12-06 13:34:30.01	2026-12-06 13:34:30.01
18	Ramesh Kulkarni	pharma@medicare.in	$2a$10$FWCyDvSx/nv3br4YHZnNV.E/SGH6ON9AcOtv2h7rxNcSyswQFsNV6	9820011224	PHARMACIST	t	2026-12-06 13:34:30.017	2026-12-06 13:34:30.017
19	Dr. Ananya Rao	dr.rao@medicare.in	$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K	9811100001	DOCTOR	t	2026-12-06 13:34:30.018	2026-12-06 13:34:30.018
20	Dr. Vikram Khan	dr.khan@medicare.in	$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K	9811100002	DOCTOR	t	2026-12-06 13:34:30.024	2026-12-06 13:34:30.024
21	Dr. Meera Iyer	dr.iyer@medicare.in	$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K	9811100003	DOCTOR	t	2026-12-06 13:34:30.025	2026-12-06 13:34:30.025
22	Dr. Arjun Nair	dr.nair@medicare.in	$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K	9811100004	DOCTOR	t	2026-12-06 13:34:30.027	2026-12-06 13:34:30.027
23	Dr. Kavya Shah	dr.shah@medicare.in	$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K	9811100005	DOCTOR	t	2026-12-06 13:34:30.028	2026-12-06 13:34:30.028
24	Dr. Rohit Das	dr.das@medicare.in	$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K	9811100006	DOCTOR	t	2026-12-06 13:34:30.029	2026-12-06 13:34:30.029
25	Priya Patel	priya@medicare.in	$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm	9876543210	PATIENT	t	2026-12-06 13:34:30.031	2026-12-06 13:34:30.031
26	Aarav Sharma	aarav@medicare.in	$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm	9876500002	PATIENT	t	2026-12-06 13:34:30.032	2026-12-06 13:34:30.032
27	Rohan Mehta	rohan@medicare.in	$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm	9876500003	PATIENT	t	2026-12-06 13:34:30.033	2026-12-06 13:34:30.033
28	Sneha Reddy	sneha@medicare.in	$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm	9876500004	PATIENT	t	2026-12-06 13:34:30.035	2026-12-06 13:34:30.035
29	Kabir Verma	kabir@medicare.in	$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm	9876500005	PATIENT	t	2026-12-06 13:34:30.036	2026-12-06 13:34:30.036
30	Nisha Gupta	nisha@medicare.in	$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm	9876500006	PATIENT	t	2026-12-06 13:34:30.037	2026-12-06 13:34:30.037
\.


--
-- Name: appointments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.appointments_id_seq', 30, true);


--
-- Name: doctors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.doctors_id_seq', 12, true);


--
-- Name: lab_bookings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lab_bookings_id_seq', 10, true);


--
-- Name: lab_tests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lab_tests_id_seq', 12, true);


--
-- Name: medicines_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.medicines_id_seq', 32, true);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.order_items_id_seq', 16, true);


--
-- Name: orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.orders_id_seq', 10, true);


--
-- Name: patients_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.patients_id_seq', 14, true);


--
-- Name: prescription_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.prescription_items_id_seq', 20, true);


--
-- Name: prescriptions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.prescriptions_id_seq', 10, true);


--
-- Name: reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.reviews_id_seq', 24, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 30, true);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_pkey PRIMARY KEY (id);


--
-- Name: lab_bookings lab_bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_pkey PRIMARY KEY (id);


--
-- Name: lab_tests lab_tests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_tests
    ADD CONSTRAINT lab_tests_pkey PRIMARY KEY (id);


--
-- Name: medicines medicines_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicines
    ADD CONSTRAINT medicines_pkey PRIMARY KEY (id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (id);


--
-- Name: prescription_items prescription_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_pkey PRIMARY KEY (id);


--
-- Name: prescriptions prescriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: doctors_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX doctors_user_id_key ON public.doctors USING btree (user_id);


--
-- Name: idx_appointments_doctor_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_appointments_doctor_date ON public.appointments USING btree (doctor_id, appointment_date);


--
-- Name: idx_appointments_patient_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_appointments_patient_date ON public.appointments USING btree (patient_id, appointment_date);


--
-- Name: idx_doctors_is_available; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_doctors_is_available ON public.doctors USING btree (is_available);


--
-- Name: idx_doctors_specialization; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_doctors_specialization ON public.doctors USING btree (specialization);


--
-- Name: idx_lab_bookings_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lab_bookings_patient ON public.lab_bookings USING btree (patient_id);


--
-- Name: idx_medicines_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_medicines_category ON public.medicines USING btree (category);


--
-- Name: idx_medicines_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_medicines_name ON public.medicines USING btree (name);


--
-- Name: idx_orders_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_orders_patient ON public.orders USING btree (patient_id);


--
-- Name: idx_prescriptions_doctor; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_prescriptions_doctor ON public.prescriptions USING btree (doctor_id);


--
-- Name: idx_prescriptions_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_prescriptions_patient ON public.prescriptions USING btree (patient_id);


--
-- Name: idx_reviews_doctor; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reviews_doctor ON public.reviews USING btree (doctor_id);


--
-- Name: lab_tests_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX lab_tests_name_key ON public.lab_tests USING btree (name);


--
-- Name: patients_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX patients_user_id_key ON public.patients USING btree (user_id);


--
-- Name: prescriptions_appointment_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX prescriptions_appointment_id_key ON public.prescriptions USING btree (appointment_id);


--
-- Name: reviews_appointment_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX reviews_appointment_id_key ON public.reviews USING btree (appointment_id);


--
-- Name: uq_active_doctor_slot; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_active_doctor_slot ON public.appointments USING btree (doctor_id, appointment_date, slot_time) WHERE (status <> 'CANCELLED'::public."AppointmentStatus");


--
-- Name: uq_active_patient_slot; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_active_patient_slot ON public.appointments USING btree (patient_id, appointment_date, slot_time) WHERE (status <> 'CANCELLED'::public."AppointmentStatus");


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: appointments appointments_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointments appointments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: doctors doctors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lab_bookings lab_bookings_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: lab_bookings lab_bookings_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: lab_bookings lab_bookings_lab_test_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_lab_test_id_fkey FOREIGN KEY (lab_test_id) REFERENCES public.lab_tests(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: lab_bookings lab_bookings_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order_items order_items_medicine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_medicine_id_fkey FOREIGN KEY (medicine_id) REFERENCES public.medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: orders orders_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: patients patients_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: prescription_items prescription_items_medicine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_medicine_id_fkey FOREIGN KEY (medicine_id) REFERENCES public.medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescription_items prescription_items_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: prescriptions prescriptions_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescriptions prescriptions_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescriptions prescriptions_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: reviews reviews_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: reviews reviews_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reviews reviews_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict cwfhk7V0VWHdaGC3udbj8ovoHOHRaDwF8eLs0WI26MbihYVunMMOAoN0aajX22N

