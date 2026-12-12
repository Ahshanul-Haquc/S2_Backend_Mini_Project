GRANT USAGE ON SCHEMA public TO :"app_role";

GRANT SELECT, INSERT ON TABLE public.users TO :"app_role";
GRANT SELECT, INSERT, UPDATE, DELETE
    ON TABLE public.event_registrations TO :"app_role";

GRANT USAGE, SELECT
    ON SEQUENCE public.users_id_seq, public.event_registrations_id_seq
    TO :"app_role";
