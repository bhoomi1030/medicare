--
-- PostgreSQL database dump
--

\restrict gSQWNsFCrlONxcnYLZKWg2LyLUKhnCiEwU6zUedqZr5GS9ZQbc20NIZcQi57aOb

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
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public._prisma_migrations VALUES ('919330dc-8005-4f21-aaeb-8269acc84692', 'af5b3a9de49c3714282437048c75855305ae21e8076a080863ef6202d7df473c', '2026-12-06 18:56:11.820127+05:30', '20261206132438_init', NULL, NULL, '2026-12-06 18:56:11.768168+05:30', 1);


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.users VALUES (17, 'Vikram Deshmukh', 'admin@medicare.in', '$2a$10$6hNO04PSVIBHFQTF3VPFKu/rwIDZz86vPtfoqPgCi56DaHllh2q2W', '9820011223', 'ADMIN', true, '2026-12-06 13:34:30.01', '2026-12-06 13:34:30.01');
INSERT INTO public.users VALUES (18, 'Ramesh Kulkarni', 'pharma@medicare.in', '$2a$10$FWCyDvSx/nv3br4YHZnNV.E/SGH6ON9AcOtv2h7rxNcSyswQFsNV6', '9820011224', 'PHARMACIST', true, '2026-12-06 13:34:30.017', '2026-12-06 13:34:30.017');
INSERT INTO public.users VALUES (19, 'Dr. Ananya Rao', 'dr.rao@medicare.in', '$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K', '9811100001', 'DOCTOR', true, '2026-12-06 13:34:30.018', '2026-12-06 13:34:30.018');
INSERT INTO public.users VALUES (20, 'Dr. Vikram Khan', 'dr.khan@medicare.in', '$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K', '9811100002', 'DOCTOR', true, '2026-12-06 13:34:30.024', '2026-12-06 13:34:30.024');
INSERT INTO public.users VALUES (21, 'Dr. Meera Iyer', 'dr.iyer@medicare.in', '$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K', '9811100003', 'DOCTOR', true, '2026-12-06 13:34:30.025', '2026-12-06 13:34:30.025');
INSERT INTO public.users VALUES (22, 'Dr. Arjun Nair', 'dr.nair@medicare.in', '$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K', '9811100004', 'DOCTOR', true, '2026-12-06 13:34:30.027', '2026-12-06 13:34:30.027');
INSERT INTO public.users VALUES (23, 'Dr. Kavya Shah', 'dr.shah@medicare.in', '$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K', '9811100005', 'DOCTOR', true, '2026-12-06 13:34:30.028', '2026-12-06 13:34:30.028');
INSERT INTO public.users VALUES (24, 'Dr. Rohit Das', 'dr.das@medicare.in', '$2a$10$cSCIkBiHtaLMKd11zEoMZeLOFeT9kMsE/FVmCswYwHWy1GRBmJO.K', '9811100006', 'DOCTOR', true, '2026-12-06 13:34:30.029', '2026-12-06 13:34:30.029');
INSERT INTO public.users VALUES (25, 'Priya Patel', 'priya@medicare.in', '$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm', '9876543210', 'PATIENT', true, '2026-12-06 13:34:30.031', '2026-12-06 13:34:30.031');
INSERT INTO public.users VALUES (26, 'Aarav Sharma', 'aarav@medicare.in', '$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm', '9876500002', 'PATIENT', true, '2026-12-06 13:34:30.032', '2026-12-06 13:34:30.032');
INSERT INTO public.users VALUES (27, 'Rohan Mehta', 'rohan@medicare.in', '$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm', '9876500003', 'PATIENT', true, '2026-12-06 13:34:30.033', '2026-12-06 13:34:30.033');
INSERT INTO public.users VALUES (28, 'Sneha Reddy', 'sneha@medicare.in', '$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm', '9876500004', 'PATIENT', true, '2026-12-06 13:34:30.035', '2026-12-06 13:34:30.035');
INSERT INTO public.users VALUES (29, 'Kabir Verma', 'kabir@medicare.in', '$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm', '9876500005', 'PATIENT', true, '2026-12-06 13:34:30.036', '2026-12-06 13:34:30.036');
INSERT INTO public.users VALUES (30, 'Nisha Gupta', 'nisha@medicare.in', '$2a$10$cpK51PJTaCuOLbk5nfuv1eNbayfFfcORVt3X/KLB9j.58SzXxEcwm', '9876500006', 'PATIENT', true, '2026-12-06 13:34:30.037', '2026-12-06 13:34:30.037');


--
-- Data for Name: doctors; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.doctors VALUES (7, 19, 'Cardiologist', 'MBBS, MD (Cardiology), DM', 14, 800.00, 4.90, 'Senior Interventional Cardiologist specializing in preventive cardiology, hypertension, and heart failure management with 14+ years of clinical experience.', '{"endTime": "21:30", "breakEnd": "14:30", "startTime": "09:00", "breakStart": "13:30", "workingDays": ["Mon", "Tue", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}', true, '2026-12-06 13:34:30.018', '2026-12-06 13:34:30.018');
INSERT INTO public.doctors VALUES (8, 20, 'Dermatologist', 'MBBS, MD (Dermatology)', 9, 600.00, 4.70, 'Clinical and cosmetic dermatologist treating chronic eczema, acne, skin allergies, and hair disorders using evidence-based therapies.', '{"endTime": "20:30", "breakEnd": "15:00", "startTime": "10:00", "breakStart": "14:00", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}', true, '2026-12-06 13:34:30.024', '2026-12-06 13:34:30.024');
INSERT INTO public.doctors VALUES (9, 21, 'Pediatrician', 'MBBS, MD (Pediatrics)', 12, 700.00, 4.80, 'Compassionate pediatrician focused on child nutrition, immunization schedules, newborn care, and childhood respiratory infections.', '{"endTime": "20:00", "breakEnd": "14:00", "startTime": "09:00", "breakStart": "13:00", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}', true, '2026-12-06 13:34:30.025', '2026-12-06 13:34:30.025');
INSERT INTO public.doctors VALUES (10, 22, 'Orthopedic', 'MBBS, MS (Orthopedics)', 11, 900.00, 4.60, 'Orthopedic surgeon experienced in sports injuries, joint preservation, arthroscopy, and spine rehabilitation.', '{"endTime": "19:30", "breakEnd": "14:30", "startTime": "09:30", "breakStart": "13:30", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], "slotDurationMinutes": 30}', true, '2026-12-06 13:34:30.027', '2026-12-06 13:34:30.027');
INSERT INTO public.doctors VALUES (11, 23, 'General Physician', 'MBBS, DNB (Family Medicine)', 7, 500.00, 4.80, 'Primary care physician managing acute fevers, seasonal viral infections, diabetes, thyroid disorders, and preventive health checkups.', '{"endTime": "21:00", "breakEnd": "14:00", "startTime": "08:30", "breakStart": "13:00", "workingDays": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}', true, '2026-12-06 13:34:30.028', '2026-12-06 13:34:30.028');
INSERT INTO public.doctors VALUES (12, 24, 'Neurologist', 'MBBS, MD, DM (Neurology)', 15, 1000.00, 4.90, 'Senior neurologist treating migraines, epilepsy, neuropathies, stroke recovery, and movement disorders.', '{"endTime": "20:00", "breakEnd": "15:00", "startTime": "10:00", "breakStart": "14:00", "workingDays": ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], "slotDurationMinutes": 30}', true, '2026-12-06 13:34:30.029', '2026-12-06 13:34:30.029');


--
-- Data for Name: patients; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.patients VALUES (9, 25, 28, 'Female', 'O+', '402 Emerald Heights, Indiranagar, Bengaluru 560038', 'Penicillin (mild rash)', '9876543219', '2026-12-06 13:34:30.031', '2026-12-06 13:34:30.031');
INSERT INTO public.patients VALUES (10, 26, 34, 'Male', 'B+', '12 Palm Grove, Bandra West, Mumbai 400050', 'None known', '9876500099', '2026-12-06 13:34:30.032', '2026-12-06 13:34:30.032');
INSERT INTO public.patients VALUES (11, 27, 45, 'Male', 'A+', '78 Green Park, South Delhi 110016', 'Sulfa drugs', '9876500088', '2026-12-06 13:34:30.033', '2026-12-06 13:34:30.033');
INSERT INTO public.patients VALUES (12, 28, 31, 'Female', 'AB+', '24 Jubilee Hills, Hyderabad 500033', 'Dust mites', '9876500077', '2026-12-06 13:34:30.035', '2026-12-06 13:34:30.035');
INSERT INTO public.patients VALUES (13, 29, 52, 'Male', 'O-', '9 Koregaon Park, Pune 411001', 'None known', '9876500066', '2026-12-06 13:34:30.036', '2026-12-06 13:34:30.036');
INSERT INTO public.patients VALUES (14, 30, 25, 'Female', 'B-', '55 Salt Lake Sector V, Kolkata 700091', 'Aspirin', '9876500055', '2026-12-06 13:34:30.037', '2026-12-06 13:34:30.037');


--
-- Data for Name: appointments; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.appointments VALUES (17, 9, 7, '2026-12-01', '10:00', 'Mild chest tightness and palpitations', 'COMPLETED', '2026-12-06 13:34:30.047', '2026-12-06 13:34:30.047');
INSERT INTO public.appointments VALUES (18, 9, 11, '2026-12-03', '11:30', 'Seasonal fever and throat irritation', 'COMPLETED', '2026-12-06 13:34:30.048', '2026-12-06 13:34:30.048');
INSERT INTO public.appointments VALUES (19, 10, 7, '2026-12-02', '15:00', 'Routine hypertension follow-up', 'COMPLETED', '2026-12-06 13:34:30.048', '2026-12-06 13:34:30.048');
INSERT INTO public.appointments VALUES (20, 11, 10, '2026-12-04', '10:30', 'Knee pain after morning jog', 'COMPLETED', '2026-12-06 13:34:30.048', '2026-12-06 13:34:30.048');
INSERT INTO public.appointments VALUES (21, 12, 8, '2026-12-05', '16:00', 'Recurring skin rash on forearm', 'COMPLETED', '2026-12-06 13:34:30.049', '2026-12-06 13:34:30.049');
INSERT INTO public.appointments VALUES (22, 13, 12, '2026-11-30', '11:00', 'Frequent afternoon migraines', 'COMPLETED', '2026-12-06 13:34:30.049', '2026-12-06 13:34:30.049');
INSERT INTO public.appointments VALUES (23, 14, 9, '2026-12-04', '14:30', 'Pediatric vaccination inquiry', 'CANCELLED', '2026-12-06 13:34:30.05', '2026-12-06 13:34:30.05');
INSERT INTO public.appointments VALUES (24, 11, 11, '2026-12-05', '09:30', 'Annual general wellness check', 'NO_SHOW', '2026-12-06 13:34:30.05', '2026-12-06 13:34:30.05');
INSERT INTO public.appointments VALUES (25, 10, 7, '2026-12-06', '19:00', 'Follow-up ECG & blood pressure review', 'CONFIRMED', '2026-12-06 13:34:30.051', '2026-12-06 13:34:30.051');
INSERT INTO public.appointments VALUES (26, 9, 7, '2026-12-06', '19:30', 'Lipid profile review & chest checkup', 'CONFIRMED', '2026-12-06 13:34:30.051', '2026-12-06 13:34:30.051');
INSERT INTO public.appointments VALUES (27, 13, 7, '2026-12-06', '20:00', 'Resting heart rate evaluation', 'CONFIRMED', '2026-12-06 13:34:30.051', '2026-12-06 13:34:30.051');
INSERT INTO public.appointments VALUES (28, 12, 11, '2026-12-06', '19:00', 'Persistent mild fever for 2 days', 'CONFIRMED', '2026-12-06 13:34:30.052', '2026-12-06 13:34:30.052');
INSERT INTO public.appointments VALUES (29, 9, 8, '2026-12-07', '11:00', 'Allergic skin patch consultation', 'CONFIRMED', '2026-12-06 13:34:30.052', '2026-12-06 13:34:30.052');
INSERT INTO public.appointments VALUES (30, 14, 12, '2026-12-07', '11:30', 'Tension headache assessment', 'CONFIRMED', '2026-12-06 13:34:30.053', '2026-12-06 13:34:30.053');


--
-- Data for Name: lab_tests; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.lab_tests VALUES (7, 'Complete Blood Count (CBC)', 'Evaluates RBC, WBC, hemoglobin, hematocrit, and platelet counts.', 450.00, 12, true, '2026-12-06 13:34:30.067', '2026-12-06 13:34:30.067');
INSERT INTO public.lab_tests VALUES (8, 'Lipid Profile', 'Measures total cholesterol, HDL, LDL, and triglycerides (12h fasting).', 750.00, 24, true, '2026-12-06 13:34:30.067', '2026-12-06 13:34:30.067');
INSERT INTO public.lab_tests VALUES (9, 'HbA1c (Glycated Hemoglobin)', '3-month average blood glucose control indicator.', 550.00, 18, true, '2026-12-06 13:34:30.068', '2026-12-06 13:34:30.068');
INSERT INTO public.lab_tests VALUES (10, 'Liver Function Test (LFT)', 'Assesses SGOT, SGPT, bilirubin, albumin, and alkaline phosphatase.', 850.00, 24, true, '2026-12-06 13:34:30.068', '2026-12-06 13:34:30.068');
INSERT INTO public.lab_tests VALUES (11, 'Thyroid Profile (T3, T4, TSH)', 'Comprehensive thyroid hormone panel.', 650.00, 24, true, '2026-12-06 13:34:30.068', '2026-12-06 13:34:30.068');
INSERT INTO public.lab_tests VALUES (12, 'Vitamin D (25-Hydroxy)', 'Measures serum vitamin D deficiency or sufficiency.', 1100.00, 36, true, '2026-12-06 13:34:30.069', '2026-12-06 13:34:30.069');


--
-- Data for Name: lab_bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.lab_bookings VALUES (6, 9, 8, 7, 17, '2026-12-03', 'REPORT_READY', '/reports/lipid-profile-priya.pdf', 'Total Cholesterol: 178 mg/dL (Normal), LDL: 96 mg/dL, HDL: 54 mg/dL, Triglycerides: 132 mg/dL. Healthy lipid balance.', '2026-12-06 13:34:30.069', '2026-12-06 13:34:30.069');
INSERT INTO public.lab_bookings VALUES (7, 9, 7, 11, 18, '2026-12-05', 'SAMPLE_COLLECTED', NULL, NULL, '2026-12-06 13:34:30.07', '2026-12-06 13:34:30.07');
INSERT INTO public.lab_bookings VALUES (8, 9, 12, NULL, NULL, '2026-12-07', 'BOOKED', NULL, NULL, '2026-12-06 13:34:30.071', '2026-12-06 13:34:30.071');
INSERT INTO public.lab_bookings VALUES (9, 10, 9, NULL, NULL, '2026-12-04', 'REPORT_READY', '/reports/hba1c-aarav.pdf', 'HbA1c: 5.5% (Normal non-diabetic range < 5.7%).', '2026-12-06 13:34:30.072', '2026-12-06 13:34:30.072');
INSERT INTO public.lab_bookings VALUES (10, 11, 10, NULL, NULL, '2026-12-06', 'BOOKED', NULL, NULL, '2026-12-06 13:34:30.072', '2026-12-06 13:34:30.072');


--
-- Data for Name: medicines; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.medicines VALUES (17, 'Paracetamol 650mg', 'Analgesic', 'Fever reducer and mild-to-moderate pain reliever.', 32.00, 120, '2027-12-06', true, '2026-12-06 13:34:30.039', '2026-12-06 13:34:30.039');
INSERT INTO public.medicines VALUES (18, 'Cetirizine 10mg', 'Antihistamine', 'Non-drowsy relief for seasonal allergies and rhinitis.', 18.00, 8, '2027-08-03', true, '2026-12-06 13:34:30.04', '2026-12-06 13:34:30.04');
INSERT INTO public.medicines VALUES (19, 'Azithromycin 250mg', 'Antibiotic', 'Macrolide antibiotic for bacterial respiratory infections.', 145.00, 0, '2027-10-02', true, '2026-12-06 13:34:30.04', '2026-12-06 13:34:30.04');
INSERT INTO public.medicines VALUES (20, 'Vitamin C 500mg Chewable', 'Supplement', 'Daily immunity support and antioxidant supplement.', 45.00, 85, '2028-01-10', true, '2026-12-06 13:34:30.041', '2026-12-06 13:34:30.041');
INSERT INTO public.medicines VALUES (21, 'Omeprazole 20mg', 'Gastrointestinal', 'Proton pump inhibitor for acidity and GERD relief.', 55.00, 64, '2027-09-12', true, '2026-12-06 13:34:30.041', '2026-12-06 13:34:30.041');
INSERT INTO public.medicines VALUES (22, 'Amoxicillin 500mg', 'Antibiotic', 'Broad-spectrum penicillin antibiotic.', 95.00, 42, '2027-06-24', true, '2026-12-06 13:34:30.042', '2026-12-06 13:34:30.042');
INSERT INTO public.medicines VALUES (23, 'Atorvastatin 10mg', 'Cardiac', 'Cholesterol-lowering statin for cardiovascular protection.', 110.00, 54, '2027-10-22', true, '2026-12-06 13:34:30.042', '2026-12-06 13:34:30.042');
INSERT INTO public.medicines VALUES (24, 'Metformin 500mg SR', 'Diabetes', 'Sustained-release blood glucose regulator.', 68.00, 90, '2027-11-11', true, '2026-12-06 13:34:30.042', '2026-12-06 13:34:30.042');
INSERT INTO public.medicines VALUES (25, 'Pantoprazole 40mg', 'Gastrointestinal', 'Gastric acid reducer taken before breakfast.', 72.00, 48, '2027-09-02', true, '2026-12-06 13:34:30.043', '2026-12-06 13:34:30.043');
INSERT INTO public.medicines VALUES (26, 'Ibuprofen 400mg', 'Analgesic', 'Anti-inflammatory pain reliever for joint and muscle pain.', 38.00, 75, '2027-09-22', true, '2026-12-06 13:34:30.043', '2026-12-06 13:34:30.043');
INSERT INTO public.medicines VALUES (27, 'Dextromethorphan Cough Syrup', 'Respiratory', 'Dry cough suppressant syrup (100 ml).', 115.00, 5, '2027-06-04', true, '2026-12-06 13:34:30.044', '2026-12-06 13:34:30.044');
INSERT INTO public.medicines VALUES (28, 'Vitamin D3 60000 IU', 'Supplement', 'Weekly cholecalciferol softgel for bone health.', 160.00, 36, '2028-01-30', true, '2026-12-06 13:34:30.044', '2026-12-06 13:34:30.044');
INSERT INTO public.medicines VALUES (29, 'Amlodipine 5mg', 'Cardiac', 'Calcium channel blocker for blood pressure control.', 62.00, 70, '2027-11-21', true, '2026-12-06 13:34:30.045', '2026-12-06 13:34:30.045');
INSERT INTO public.medicines VALUES (30, 'Losartan 50mg', 'Cardiac', 'ARB antihypertensive medication.', 88.00, 50, '2027-10-12', true, '2026-12-06 13:34:30.045', '2026-12-06 13:34:30.045');
INSERT INTO public.medicines VALUES (31, 'Montelukast 10mg', 'Respiratory', 'Leukotriene receptor antagonist for asthma and allergic rhinitis.', 125.00, 30, '2027-08-23', true, '2026-12-06 13:34:30.045', '2026-12-06 13:34:30.045');
INSERT INTO public.medicines VALUES (32, 'Cefixime 200mg (Expired Batch)', 'Antibiotic', 'Expired stock sample — blocked from patient ordering.', 130.00, 15, '2026-10-22', true, '2026-12-06 13:34:30.046', '2026-12-06 13:34:30.046');


--
-- Data for Name: prescriptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.prescriptions VALUES (7, 17, 7, 9, 'Monitor blood pressure twice daily. Reduce sodium intake and review after 7 days.', '2026-12-06 13:34:30.053', '2026-12-06 13:34:30.053');
INSERT INTO public.prescriptions VALUES (8, 18, 11, 9, 'Drink warm water and rest. Review if fever persists beyond 3 days.', '2026-12-06 13:34:30.056', '2026-12-06 13:34:30.056');
INSERT INTO public.prescriptions VALUES (9, 19, 7, 10, 'Continue regular morning walks (30 mins). Avoid excessive caffeine.', '2026-12-06 13:34:30.058', '2026-12-06 13:34:30.058');
INSERT INTO public.prescriptions VALUES (10, 20, 10, 11, 'Apply ice pack for 15 minutes twice daily. Avoid high-impact running for 1 week.', '2026-12-06 13:34:30.059', '2026-12-06 13:34:30.059');


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.orders VALUES (7, 9, 7, 2408.00, 'DELIVERED', '402 Emerald Heights, Indiranagar, Bengaluru', '2026-12-06 13:34:30.061', '2026-12-06 13:34:30.061');
INSERT INTO public.orders VALUES (8, 9, 8, 642.00, 'PENDING', '402 Emerald Heights, Indiranagar, Bengaluru', '2026-12-06 13:34:30.063', '2026-12-06 13:34:30.063');
INSERT INTO public.orders VALUES (9, 10, NULL, 625.00, 'DELIVERED', '12 Palm Grove, Bandra West, Mumbai', '2026-12-06 13:34:30.064', '2026-12-06 13:34:30.064');
INSERT INTO public.orders VALUES (10, 12, NULL, 164.00, 'PENDING', '24 Jubilee Hills, Hyderabad', '2026-12-06 13:34:30.065', '2026-12-06 13:34:30.065');


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.order_items VALUES (10, 7, 29, 14, 62.00);
INSERT INTO public.order_items VALUES (11, 7, 23, 14, 110.00);
INSERT INTO public.order_items VALUES (12, 8, 17, 6, 32.00);
INSERT INTO public.order_items VALUES (13, 8, 20, 10, 45.00);
INSERT INTO public.order_items VALUES (14, 9, 31, 5, 125.00);
INSERT INTO public.order_items VALUES (15, 10, 17, 4, 32.00);
INSERT INTO public.order_items VALUES (16, 10, 18, 2, 18.00);


--
-- Data for Name: prescription_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.prescription_items VALUES (12, 7, 29, '5 mg', 'Once daily (morning)', '14 days', 14, 'Take after breakfast');
INSERT INTO public.prescription_items VALUES (13, 7, 23, '10 mg', 'Once at night', '14 days', 14, 'Take before sleep');
INSERT INTO public.prescription_items VALUES (14, 8, 17, '1 tablet (650mg)', 'Twice daily', '3 days', 6, 'After meals');
INSERT INTO public.prescription_items VALUES (15, 8, 18, '1 tablet (10mg)', 'Once at night', '5 days', 5, 'May cause mild drowsiness');
INSERT INTO public.prescription_items VALUES (16, 8, 20, '1 tablet', 'Once daily', '10 days', 10, 'Chewable after lunch');
INSERT INTO public.prescription_items VALUES (17, 9, 29, '5 mg', 'Once daily', '30 days', 30, NULL);
INSERT INTO public.prescription_items VALUES (18, 9, 21, '20 mg', 'Once before breakfast', '15 days', 15, NULL);
INSERT INTO public.prescription_items VALUES (19, 10, 26, '400 mg', 'Twice daily', '5 days', 10, 'Take strictly after food');
INSERT INTO public.prescription_items VALUES (20, 10, 21, '20 mg', 'Once daily', '5 days', 5, NULL);


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.reviews VALUES (13, 7, 9, 17, 5, 'Dr. Rao listened patiently, explained my ECG clearly, and gave practical lifestyle advice.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (14, 7, 10, 19, 5, 'Very punctual and thorough cardiac consultation. Highly recommend.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (15, 11, 9, 18, 5, 'Quick diagnosis and clear digital prescription. Felt better within two days.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (16, 10, 11, 20, 4, 'Helpful physiotherapy guidance for my knee strain without pushing unnecessary scans.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (17, 8, 12, 21, 5, 'Gentle approach and clear explanation of skin allergy triggers.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (18, 12, 13, 22, 5, 'Accurate migraine evaluation and preventive plan that really helped.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (19, 9, 10, NULL, 5, 'Wonderful pediatrician, very reassuring with children.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (20, 9, 12, NULL, 5, 'Detailed guidance and zero wait time.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (21, 8, 11, NULL, 4, 'Clear treatment plan and follow-up instructions.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (22, 10, 13, NULL, 5, 'Very knowledgeable orthopedic specialist.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (23, 11, 14, NULL, 5, 'Warm and attentive general physician.', '2026-12-06 13:34:30.073');
INSERT INTO public.reviews VALUES (24, 12, 9, NULL, 5, 'Excellent neurological assessment and clear communication.', '2026-12-06 13:34:30.073');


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
-- PostgreSQL database dump complete
--

\unrestrict gSQWNsFCrlONxcnYLZKWg2LyLUKhnCiEwU6zUedqZr5GS9ZQbc20NIZcQi57aOb

