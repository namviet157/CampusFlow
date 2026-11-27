-- Run as the PostgreSQL administrator in the existing n8n database.
-- CampusFlow can read this projection only; it cannot read workflows or credentials.
BEGIN;
CREATE OR REPLACE VIEW public.campusflow_gmail_status AS
WITH gmail_workflows AS (
    SELECT w.id, w.active, w.nodes, w."activeVersionId"
    FROM public.workflow_entity w
    WHERE EXISTS (
        SELECT 1 FROM json_array_elements(w.nodes) n
        WHERE n->>'name' = 'List Gmail messages'
          AND n->'parameters'->>'url' LIKE 'https://gmail.googleapis.com/%'
    )
)
SELECT count(*) > 0 AS workflow_present,
       coalesce(bool_or(w.active AND (
           SELECT bool_or(n->>'type' = 'n8n-nodes-base.scheduleTrigger'
                          AND NOT coalesce((n->>'disabled')::boolean,false))
           FROM json_array_elements(h.nodes) n
       )), false) AS polling,
       coalesce(bool_or((
           SELECT count(*) >= 2
           FROM json_array_elements(w.nodes) n
           WHERE n->>'name' IN ('List Gmail messages','Read Gmail message')
             AND EXISTS (SELECT 1 FROM public.credentials_entity c
                         WHERE c.id = n->'credentials'->'oAuth2Api'->>'id'
                           AND c.type = 'oAuth2Api')
       )), false) AS oauth_configured,
       coalesce(bool_or(w.active AND h.nodes IS NULL), false) AS publication_unknown,
       (SELECT CASE WHEN e.status IN ('success','error','crashed','running','waiting','canceled')
                    THEN e.status ELSE 'unknown' END
        FROM public.execution_entity e JOIN gmail_workflows g ON g.id = e."workflowId"
        ORDER BY e.id DESC LIMIT 1) AS last_run_status
FROM gmail_workflows w
LEFT JOIN public.workflow_history h ON h."versionId" = w."activeVersionId";
REVOKE ALL ON public.campusflow_gmail_status FROM PUBLIC;
GRANT CONNECT ON DATABASE n8n TO campus;
GRANT SELECT ON public.campusflow_gmail_status TO campus;
COMMIT;
