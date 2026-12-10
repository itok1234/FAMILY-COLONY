import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-fc-bootstrap-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const encoder = new TextEncoder();
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
function makeCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}
function authEmail(username: string): string {
  const hex = Array.from(encoder.encode(username.trim().toLowerCase()))
    .map(b => b.toString(16).padStart(2, "0")).join("");
  return `fc_${hex}@members.familycolony.invalid`;
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS") || "{}";
  let secretKeys: Record<string, string> = {};
  try { secretKeys = JSON.parse(secretKeysRaw); } catch { secretKeys = {}; }
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || secretKeys.default;
  if (!url || !serviceKey) return json({ error: "server_not_configured" }, 500);

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "get_app_status") {
      const { data: status, error: statusError } = await admin.from("fc_app_control")
        .select("announcement_active,maintenance_mode,title,message,starts_at,ends_at,updated_at")
        .eq("singleton", true).maybeSingle();
      if (statusError) return json({ error: "app_status_unavailable" }, 500);
      return json({ ok: true, status: status || {
        announcement_active: false, maintenance_mode: false, title: "", message: ""
      } });
    }

    if (action === "publish_app_status") {
      const authHeader = req.headers.get("Authorization") || "";
      const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      if (!bearer) return json({ error: "developer_auth_required" }, 401);
      const { data: authData, error: authError } = await admin.auth.getUser(bearer);
      if (authError || !authData.user) return json({ error: "developer_auth_invalid" }, 401);
      const { data: developer, error: developerError } = await admin.from("fc_members")
        .select("member_id,role,status").eq("auth_user_id", authData.user.id).maybeSingle();
      if (developerError || !developer ||
          String(developer.role || "").toLowerCase() !== "developer" ||
          !["aktif", "active"].includes(String(developer.status || "").toLowerCase())) {
        return json({ error: "developer_only" }, 403);
      }
      const announcementActive = body.announcement_active === true;
      const maintenanceMode = body.maintenance_mode === true;
      const title = String(body.title || "").trim().slice(0, 100);
      const message = String(body.message || "").trim().slice(0, 2000);
      const startsAt = body.starts_at ? new Date(body.starts_at).toISOString() : null;
      const endsAt = body.ends_at ? new Date(body.ends_at).toISOString() : null;
      if ((announcementActive || maintenanceMode) && (title.length < 3 || message.length < 5)) {
        return json({ error: "maintenance_message_required" }, 400);
      }
      const { data: saved, error: saveError } = await admin.from("fc_app_control").upsert({
        singleton: true, announcement_active: announcementActive,
        maintenance_mode: maintenanceMode, title, message,
        starts_at: startsAt, ends_at: endsAt, updated_by: developer.member_id,
        updated_at: new Date().toISOString()
      }, { onConflict: "singleton" }).select("announcement_active,maintenance_mode,title,message,starts_at,ends_at,updated_at").single();
      if (saveError) return json({ error: "maintenance_publish_failed" }, 500);
      return json({ ok: true, status: saved });
    }

    if (action === "developer_pin_setup") {
      const expected = (Deno.env.get("FC_BOOTSTRAP_SECRET") || "").trim();
      const supplied = (req.headers.get("x-fc-bootstrap-secret") || "").trim();
      const pin = String(body.pin || "");
      if (!expected || supplied.length < 32 || supplied !== expected) return json({ error: "developer_pin_setup_unavailable" }, 403);
      if (!/^\d{6}$/.test(pin)) return json({ error: "developer_pin_invalid_format" }, 400);
      const { data: initialized, error: initError } = await admin.rpc("fc_reset_developer_pin", { p_pin: pin });
      if (initError) return json({ error: "developer_pin_setup_failed" }, 500);
      if (!initialized) return json({ error: "developer_pin_setup_failed" }, 500);
      return json({ ok: true });
    }

    if (action === "developer_pin_login") {
      const pin = String(body.pin || "");
      if (!/^\d{6}$/.test(pin)) return json({ error: "developer_pin_rejected" }, 401);
      const { data: verified, error: verifyError } = await admin.rpc("fc_verify_developer_pin", { p_pin: pin });
      if (verifyError) return json({ error: "developer_pin_verification_failed" }, 500);
      if (!verified) return json({ error: "developer_pin_rejected" }, 401);
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,name,username,role,status,auth_user_id").ilike("role", "developer").neq("username", "edrick").in("status", ["Aktif", "active"]).maybeSingle();
      if (memberError || !member || !member.username || !member.auth_user_id) {
        return json({ error: "developer_member_not_eligible" }, 403);
      }
      const { data: linkedAuth, error: linkedError } = await admin.auth.admin.getUserById(member.auth_user_id);
      if (linkedError || !linkedAuth.user || String(linkedAuth.user.email || "").toLowerCase() !== authEmail(member.username).toLowerCase()) {
        return json({ error: "developer_auth_account_missing" }, 409);
      }
      const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}";
      let publishableKeys: Record<string, string> = {};
      try { publishableKeys = JSON.parse(publishableKeysRaw); } catch { publishableKeys = {}; }
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || publishableKeys.default;
      if (!anonKey) return json({ error: "auth_server_not_configured" }, 500);
      const publicClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
      const { data: generated, error: generateError } = await admin.auth.admin.generateLink({ type: "magiclink", email: authEmail(member.username) });
      const tokenHash = generated?.properties?.hashed_token;
      if (generateError || !tokenHash) return json({ error: "developer_session_issue_failed" }, 500);
      const { data: signedIn, error: verifyOtpError } = await publicClient.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
      if (verifyOtpError || !signedIn.user || !signedIn.session) return json({ error: "developer_session_issue_failed" }, 500);
      return json({
        ok: true,
        member: { member_id: member.member_id, name: member.name, username: member.username, role: "Developer", status: "Aktif" },
        access_token: signedIn.session.access_token, refresh_token: signedIn.session.refresh_token,
        expires_in: signedIn.session.expires_in, anon_key: anonKey
      });
    }

    if (action === "developer_password_setup") {
      const expected = (Deno.env.get("FC_BOOTSTRAP_SECRET") || "").trim();
      const supplied = (req.headers.get("x-fc-bootstrap-secret") || "").trim();
      const initialPassword = String(body.initial_password || "");
      if (!expected) return json({ error: "bootstrap_secret_not_configured" }, 503);
      if (supplied.length < 32 || supplied !== expected) return json({ error: "bootstrap_secret_mismatch" }, 403);
      if (initialPassword.length < 12) return json({ error: "initial_password_min_12" }, 400);
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,username,name,role,status,auth_user_id").eq("role", "Developer").neq("username", "edrick").in("status", ["Aktif", "active"]).maybeSingle();
      if (memberError) return json({ error: "developer_member_lookup_failed" }, 500);
      if (!member || !member.username) return json({ error: "developer_member_missing_or_ambiguous" }, 409);

      // Normalize legacy capitalization and restore the reserved owner role only
      // after the bootstrap secret has been verified above.
      const normalizedStatus = String(member.status || "").trim().toLowerCase();
      if (!["aktif", "active"].includes(normalizedStatus)) {
        return json({ error: "developer_member_inactive" }, 409);
      }
      const memberPatch: Record<string, string> = {};
      if (String(member.role || "").trim().toLowerCase() !== "developer") memberPatch.role = "Developer";
      if (member.status !== "Aktif") memberPatch.status = "Aktif";
      if (Object.keys(memberPatch).length) {
        const { error: repairError } = await admin.from("fc_members")
          .update(memberPatch).eq("member_id", member.member_id);
        if (repairError) return json({ error: "developer_member_repair_failed" }, 500);
      }

      const expectedEmail = authEmail(member.username);
      let authUserId = member.auth_user_id as string | null;
      if (authUserId) {
        // Make setup repeatable if the first attempt already linked the Auth user.
        const { data: existingAuth, error: existingAuthError } = await admin.auth.admin.getUserById(authUserId);
        if (existingAuthError || !existingAuth.user) return json({ error: "developer_account_link_missing" }, 409);
        if (String(existingAuth.user.email || "").toLowerCase() !== expectedEmail.toLowerCase()) {
          return json({ error: "developer_account_link_mismatch" }, 409);
        }
        const { error: resetError } = await admin.auth.admin.updateUserById(authUserId, {
          password: initialPassword,
          email_confirm: true,
          user_metadata: { ...existingAuth.user.user_metadata, family_colony_username: member.username, fc_must_change_password: true },
        });
        if (resetError) return json({ error: "developer_account_setup_failed" }, 409);
      } else {
        const { data: created, error: createError } = await admin.auth.admin.createUser({
          email: expectedEmail, password: initialPassword, email_confirm: true,
          user_metadata: { family_colony_username: member.username, fc_must_change_password: true },
        });
        if (createError || !created.user) return json({ error: "developer_account_setup_failed" }, 409);
        authUserId = created.user.id;
        const { error: linkError } = await admin.from("fc_members").update({ auth_user_id: authUserId })
          .eq("member_id", member.member_id).is("auth_user_id", null);
        if (linkError) {
          await admin.auth.admin.deleteUser(authUserId);
          return json({ error: "developer_account_link_failed" }, 500);
        }
      }
      return json({ ok: true, username: member.username, must_change_password: true });
    }

    if (action === "developer_change_password") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const newPassword = String(body.new_password || "");
      if (!bearer) return json({ error: "authentication_required" }, 401);
      if (newPassword.length < 12) return json({ error: "password_min_12" }, 400);
      const { data: authData, error: authError } = await admin.auth.getUser(bearer);
      if (authError || !authData.user) return json({ error: "invalid_session" }, 401);
      const { data: member } = await admin.from("fc_members").select("username,role,status,auth_user_id")
        .eq("auth_user_id", authData.user.id).maybeSingle();
      if (!member || String(member.username || "").toLowerCase() === "edrick" ||
          String(member.role || "").toLowerCase() !== "developer" ||
          !["aktif", "active"].includes(String(member.status || "").toLowerCase()) ||
          member.auth_user_id !== authData.user.id) {
        return json({ error: "not_authorized" }, 403);
      }
      const { error: updateError } = await admin.auth.admin.updateUserById(authData.user.id, {
        password: newPassword,
        user_metadata: { ...authData.user.user_metadata, fc_must_change_password: false },
      });
      if (updateError) return json({ error: "password_update_failed" }, 500);
      return json({ ok: true, must_change_password: false });
    }


    if (action === "issue_guest_recommendation") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!bearer) return json({ error: "authentication_required" }, 401);
      const { data: authData, error: authError } = await admin.auth.getUser(bearer);
      if (authError || !authData.user) return json({ error: "invalid_session" }, 401);
      const { data: recommender, error: recommenderError } = await admin.from("fc_members")
        .select("member_id,name,role,status").eq("auth_user_id", authData.user.id).maybeSingle();
      if (recommenderError || !recommender ||
          !["aktif", "active"].includes(String(recommender.status || "").trim().toLowerCase())) {
        return json({ error: "active_member_required" }, 403);
      }
      const code = makeCode();
      const { error: insertError } = await admin.from("fc_guest_recommendation_codes").insert({
        code_hash: await sha256(code),
        created_by_auth_user_id: authData.user.id,
        created_by_member_id: recommender.member_id,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      if (insertError) return json({ error: "guest_recommendation_issue_failed" }, 500);
      return json({ ok: true, recommendation_code: code, expires_in_hours: 24, uses: 1 });
    }

    if (action === "guest_recommendation_login") {
      const guestName = String(body.guest_name || "").trim();
      const code = String(body.recommendation_code || "").trim().toUpperCase();
      if (guestName.length < 2 || guestName.length > 40 || !/^[A-F0-9]{16}$/.test(code)) {
        return json({ error: "guest_recommendation_input_invalid" }, 400);
      }
      const codeHash = await sha256(code);
      const { data: invite, error: inviteError } = await admin.from("fc_guest_recommendation_codes")
        .select("id,created_by_member_id,expires_at,used_at")
        .eq("code_hash", codeHash).maybeSingle();
      if (inviteError || !invite || invite.used_at || Date.parse(invite.expires_at) <= Date.now()) {
        return json({ error: "guest_recommendation_invalid_expired_or_used" }, 401);
      }
      const { data: recommenderCheck, error: recommenderCheckError } = await admin.from("fc_members")
        .select("name,status").eq("member_id", invite.created_by_member_id).maybeSingle();
      if (recommenderCheckError || !recommenderCheck ||
          !["aktif", "active"].includes(String(recommenderCheck.status || "").trim().toLowerCase())) {
        return json({ error: "guest_recommender_inactive" }, 403);
      }
      const now = new Date().toISOString();
      const { data: consumed, error: consumeError } = await admin.from("fc_guest_recommendation_codes")
        .update({ used_at: now, guest_name: guestName })
        .eq("id", invite.id).is("used_at", null).gt("expires_at", now)
        .select("id,created_by_member_id").maybeSingle();
      if (consumeError || !consumed) return json({ error: "guest_recommendation_invalid_expired_or_used" }, 401);
      const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
      const guestSessionToken = makeCode() + makeCode();
      const { error: visitError } = await admin.from("fc_guest_visits").insert({
        recommendation_code_id: consumed.id,
        display_name: guestName,
        recommender_member_id: consumed.created_by_member_id,
        token_hash: await sha256(guestSessionToken),
        expires_at: expiresAt,
      });
      if (visitError) return json({ error: "guest_visit_record_failed" }, 500);
      return json({ ok: true, guest: { name: guestName, role: "Guest",
        guest_session_token: guestSessionToken,
        recommended_by: recommenderCheck.name || "Member Family Colony", expires_at: expiresAt } });
    }

    if (action === "guest_membership_apply") {
      const token = String(body.guest_session_token || "");
      const applicantName = String(body.applicant_name || "").trim();
      const contact = String(body.contact || "").trim();
      const reason = String(body.reason || "").trim();
      if (!/^[A-F0-9]{32}$/.test(token) || applicantName.length < 2 || applicantName.length > 60 ||
          contact.length > 100 || reason.length < 10 || reason.length > 500) {
        return json({ error: "guest_application_input_invalid" }, 400);
      }
      const { data: visit, error: visitError } = await admin.from("fc_guest_visits")
        .select("id,display_name,recommender_member_id,expires_at,status")
        .eq("token_hash", await sha256(token)).maybeSingle();
      if (visitError || !visit || visit.status !== "active" || Date.parse(visit.expires_at) <= Date.now()) {
        return json({ error: "guest_session_invalid_or_expired" }, 401);
      }
      const { data: application, error: applicationError } = await admin.from("fc_guest_membership_applications")
        .insert({
          guest_visit_id: visit.id,
          applicant_name: applicantName,
          contact: contact || null,
          reason,
          recommender_member_id: visit.recommender_member_id,
          status: "pending",
        })
        .select("id").single();
      if (applicationError || !application) return json({ error: "guest_application_save_failed" }, 500);
      return json({ ok: true, application_id: application.id, status: "pending" });
    }

    if (action === "bootstrap_developer_issue") {
      const expected = Deno.env.get("FC_BOOTSTRAP_SECRET");
      const supplied = req.headers.get("x-fc-bootstrap-secret") || "";
      if (!expected || supplied.length < 32 || supplied !== expected) {
        return json({ error: "bootstrap_not_authorized" }, 403);
      }
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,username,name,role,status,auth_user_id")
        .eq("username", "edrick").maybeSingle();
      if (memberError || !member || member.status !== "Aktif" || member.role !== "Developer" || member.auth_user_id) {
        return json({ error: "developer_member_not_eligible" }, 409);
      }
      const code = makeCode();
      const { error } = await admin.from("fc_member_activation_codes").upsert({
        member_id: member.member_id,
        code_hash: await sha256(code),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        created_by: null,
        used_at: null,
      });
      if (error) return json({ error: "developer_activation_issue_failed" }, 500);
      return json({ ok: true, username: member.username, activation_code: code, expires_in_hours: 24 });
    }

    if (action === "bootstrap_issue") {
      const expected = Deno.env.get("FC_BOOTSTRAP_SECRET");
      const supplied = req.headers.get("x-fc-bootstrap-secret") || "";
      if (!expected || supplied.length < 20 || supplied !== expected) {
        return json({ error: "bootstrap_not_authorized" }, 403);
      }
      const { data: existing } = await admin.from("fc_members")
        .select("member_id").not("auth_user_id", "is", null).limit(1);
      if (existing && existing.length) return json({ error: "bootstrap_already_used" }, 409);

      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,username,name,role,status,auth_user_id")
        .eq("username", "dhita").maybeSingle();
      if (memberError || !member || member.status !== "Aktif" || member.role !== "Kepsuk" || member.auth_user_id) {
        return json({ error: "bootstrap_member_not_eligible" }, 409);
      }
      const code = makeCode();
      const hash = await sha256(code);
      const { error } = await admin.from("fc_member_activation_codes").upsert({
        member_id: member.member_id,
        code_hash: hash,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        created_by: null,
        used_at: null,
      });
      if (error) return json({ error: "bootstrap_issue_failed" }, 500);
      return json({ ok: true, username: member.username, activation_code: code, expires_in_hours: 24 });
    }

    if (action === "member_registration_list") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!bearer) return json({error:"authentication_required"},401);
      const {data:authData,error:authError}=await admin.auth.getUser(bearer);
      if(authError||!authData.user)return json({error:"invalid_session"},401);
      const {data:staff,error:staffError}=await admin.from("fc_members").select("role,status")
        .eq("auth_user_id",authData.user.id).maybeSingle();
      if(staffError||!staff||String(staff.status||"").trim().toLowerCase()!=="aktif"||
        !["kepsuk","deputi","admin"].includes(String(staff.role||"").trim().toLowerCase()))
        return json({error:"not_authorized"},403);
      const {data:apps,error}=await admin.from("fc_member_registration_applications")
        .select("id,applicant_name,desired_username,contact,reason,status,created_at")
        .in("status",["pending","reviewing"]).order("created_at",{ascending:true}).limit(100);
      if(error)return json({error:"registration_list_failed"},500);
      return json({ok:true,applications:apps||[]});
    }

    if (action === "member_registration_review") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!bearer) return json({ error: "authentication_required" }, 401);
      const { data: authData, error: authError } = await admin.auth.getUser(bearer);
      if (authError || !authData.user) return json({ error: "invalid_session" }, 401);
      const { data: staff, error: staffError } = await admin.from("fc_members")
        .select("member_id,role,status").eq("auth_user_id", authData.user.id).maybeSingle();
      if (staffError || !staff ||
          String(staff.status || "").trim().toLowerCase() !== "aktif" ||
          !["kepsuk","deputi","admin"].includes(String(staff.role || "").trim().toLowerCase()))
        return json({ error: "not_authorized" }, 403);
      const applicationId = String(body.application_id || "");
      const decision = String(body.decision || "");
      const note = String(body.review_note || "").trim().slice(0,200);
      if (!applicationId || !["reviewing","approved","rejected"].includes(decision))
        return json({ error: "review_input_invalid" }, 400);
      const { data: app, error: appError } = await admin.from("fc_member_registration_applications")
        .select("id,status,desired_username,applicant_name").eq("id",applicationId).maybeSingle();
      if (appError || !app) return json({ error: "application_not_found" }, 404);
      if (app.status === "approved" || app.status === "rejected")
        return json({ error: "application_already_decided" }, 409);
      if (decision === "approved") {
        const { data: rosterMatch, error: rosterCheckError } = await admin.from("fc_members")
          .select("member_id").ilike("username", app.desired_username).limit(1);
        if (rosterCheckError) return json({ error: "roster_check_failed" }, 500);
        if (rosterMatch?.length) return json({ error: "username_already_in_roster" }, 409);
      }
      const { data: updated, error: updateError } = await admin.from("fc_member_registration_applications")
        .update({status:decision,reviewed_at:decision==="reviewing"?null:new Date().toISOString(),
          reviewed_by:staff.member_id,review_note:note||null})
        .eq("id",applicationId).in("status",["pending","reviewing"]).select("id,status").maybeSingle();
      if (updateError || !updated) return json({ error: "review_update_failed" }, 409);
      return json({ok:true,application:updated});
    }

    if (action === "member_registration_apply") {
      const applicantName = String(body.applicant_name || "").trim();
      const username = String(body.desired_username || "").trim().replace(/^@/, "").toLowerCase();
      const contact = String(body.contact || "").trim();
      const reason = String(body.reason || "").trim();
      if (applicantName.length < 2 || applicantName.length > 60 ||
          !/^[a-z0-9_]{3,24}$/.test(username) || contact.length < 3 || contact.length > 100 ||
          reason.length < 10 || reason.length > 500) {
        return json({ error: "registration_input_invalid" }, 400);
      }
      const { data: existingMember, error: memberCheckError } = await admin.from("fc_members")
        .select("member_id").ilike("username", username).limit(1);
      if (memberCheckError) return json({ error: "registration_check_failed" }, 500);
      if (existingMember?.length) return json({ error: "username_already_exists" }, 409);
      const { data: existingRequest, error: requestCheckError } = await admin.from("fc_member_registration_applications")
        .select("id").ilike("desired_username", username).in("status", ["pending", "reviewing"]).limit(1);
      if (requestCheckError) return json({ error: "registration_check_failed" }, 500);
      if (existingRequest?.length) return json({ error: "username_registration_pending" }, 409);
      const { data: application, error: insertError } = await admin.from("fc_member_registration_applications")
        .insert({ applicant_name: applicantName, desired_username: username, contact, reason, status: "pending" })
        .select("id").single();
      if (insertError || !application) return json({ error: "registration_submit_failed" }, 500);
      return json({ ok: true, application_id: application.id, status: "pending" });
    }

    if (action === "login") {
      const username = String(body.username || "").trim().replace(/^@/, "").toLowerCase();
      const password = String(body.password || "");
      if (!username || !password) return json({ error: "credentials_required" }, 400);
      const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}";
      let publishableKeys: Record<string, string> = {};
      try { publishableKeys = JSON.parse(publishableKeysRaw); } catch { publishableKeys = {}; }
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ||
        Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || publishableKeys.default;
      if (!anonKey) return json({ error: "auth_server_not_configured" }, 500);
      const publicClient = createClient(url, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      // Admin Edrick and the separate Developer PIN account use independent member rows.
      // All username/password member accounts use the same normal Supabase password flow.

      const { data: signedIn, error: signInError } = await publicClient.auth.signInWithPassword({
        email: authEmail(username),
        password,
      });
      if (signInError || !signedIn.user || !signedIn.session) {
        return json({ error: "invalid_credentials" }, 401);
      }
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,name,username,role,status")
        .eq("auth_user_id", signedIn.user.id).maybeSingle();
      if (memberError || !member || !["aktif", "active"].includes(String(member.status || "").toLowerCase())) {
        await publicClient.auth.signOut();
        return json({ error: "member_not_eligible" }, 403);
      }
      return json({
        ok: true,
        member,
        access_token: signedIn.session.access_token,
        refresh_token: signedIn.session.refresh_token,
        expires_in: signedIn.session.expires_in,
        anon_key: anonKey,
        must_change_password: member.role === "Developer" && signedIn.user.user_metadata?.fc_must_change_password === true,
      });
    }

    if (action === "issue_member_password") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!bearer) return json({ error: "authentication_required" }, 401);
      const { data: authData, error: authError } = await admin.auth.getUser(bearer);
      if (authError || !authData.user) return json({ error: "invalid_session" }, 401);
      const { data: staff, error: staffError } = await admin.from("fc_members")
        .select("member_id,role,status").eq("auth_user_id", authData.user.id).maybeSingle();
      if (staffError || !staff || !["aktif","active"].includes(String(staff.status || "").trim().toLowerCase()) ||
          !["kepsuk","deputi","admin"].includes(String(staff.role || "").trim().toLowerCase())) {
        return json({ error: "not_authorized" }, 403);
      }
      const username = String(body.username || "").trim().replace(/^@/, "").toLowerCase();
      if (!username) return json({ error: "username_required" }, 400);
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,username,name,role,status,auth_user_id")
        .eq("username", username).maybeSingle();
      if (memberError || !member || !["aktif","active"].includes(String(member.status || "").trim().toLowerCase()) ||
          String(member.role || "").trim().toLowerCase() === "developer") {
        return json({ error: "member_not_eligible" }, 409);
      }
      // Edrick's account may already have an Auth link from the earlier Developer setup.
      // Permit only an authorized staff member to issue/reset Edrick's first Admin password;
      // do not reset other linked members through this initial-password action.
      if (member.auth_user_id && username !== "edrick") {
        return json({ error: "member_password_already_issued" }, 409);
      }
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
      const bytes = crypto.getRandomValues(new Uint8Array(18));
      const initialPassword = Array.from(bytes, b => alphabet[b % alphabet.length]).join("");
      if (member.auth_user_id) {
        const { error: updateError } = await admin.auth.admin.updateUserById(member.auth_user_id, {
          password: initialPassword
        });
        if (updateError) return json({ error: "member_password_reset_failed" }, 409);
      } else {
        const email = authEmail(username);
        const { data: created, error: createError } = await admin.auth.admin.createUser({
          email, password: initialPassword, email_confirm: true,
          user_metadata: { family_colony_username: username, fc_password_issued_by: staff.member_id }
        });
        if (createError || !created.user) return json({ error: "member_password_issue_failed" }, 409);
        const { data: linked, error: linkError } = await admin.from("fc_members")
          .update({ auth_user_id: created.user.id }).eq("member_id", member.member_id).is("auth_user_id", null)
          .select("member_id").maybeSingle();
        if (linkError || !linked) {
          await admin.auth.admin.deleteUser(created.user.id);
          return json({ error: "member_password_link_failed" }, 409);
        }
      }
      return json({ ok: true, username, name: member.name, initial_password: initialPassword,
        must_change_password: true, message: "Berikan password awal ini secara pribadi kepada anggota." });
    }

    if (action === "member_change_password") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const newPassword = String(body.new_password || "");
      if (!bearer) return json({ error: "authentication_required" }, 401);
      if (newPassword.length < 10) return json({ error: "password_min_10" }, 400);
      const { data: authData, error: authError } = await admin.auth.getUser(bearer);
      if (authError || !authData.user) return json({ error: "invalid_session" }, 401);
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,role,status,auth_user_id").eq("auth_user_id", authData.user.id).maybeSingle();
      if (memberError || !member || member.auth_user_id !== authData.user.id ||
          !["aktif","active"].includes(String(member.status || "").trim().toLowerCase())) {
        return json({ error: "not_authorized" }, 403);
      }
      const { error: updateError } = await admin.auth.admin.updateUserById(authData.user.id, {
        password: newPassword,
        user_metadata: { ...authData.user.user_metadata, fc_must_change_password: false }
      });
      if (updateError) return json({ error: "password_update_failed" }, 500);
      return json({ ok: true, message: "password_changed" });
    }

    if (action === "issue_activation") {
      const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!bearer) return json({ error: "authentication_required" }, 401);
      const { data: authData, error: authError } = await admin.auth.getUser(bearer);
      if (authError || !authData.user) return json({ error: "invalid_session" }, 401);
      const { data: staff } = await admin.from("fc_members")
        .select("member_id,role,status")
        .eq("auth_user_id", authData.user.id).maybeSingle();
      if (!staff || String(staff.status || "").trim().toLowerCase() !== "aktif" ||
          !["kepsuk", "deputi", "admin"].includes(String(staff.role || "").trim().toLowerCase())) {
        return json({ error: "not_authorized" }, 403);
      }
      const username = String(body.username || "").trim().replace(/^@/, "").toLowerCase();
      if (!username) return json({ error: "username_required" }, 400);
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,username,name,status,auth_user_id")
        .eq("username", username).maybeSingle();
      if (memberError || !member || member.status !== "Aktif" || member.auth_user_id) {
        return json({ error: "member_not_eligible" }, 409);
      }
      const code = makeCode();
      const { error } = await admin.from("fc_member_activation_codes").upsert({
        member_id: member.member_id,
        code_hash: await sha256(code),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        created_by: authData.user.id,
        used_at: null,
      });
      if (error) return json({ error: "activation_issue_failed" }, 500);
      return json({ ok: true, username, name: member.name, activation_code: code, expires_in_hours: 24 });
    }

    if (action === "activate") {
      const username = String(body.username || "").trim().replace(/^@/, "").toLowerCase();
      const code = String(body.activation_code || "").trim().toUpperCase();
      const password = String(body.password || "");
      if (!username || !/^[A-F0-9]{16}$/.test(code) || password.length < 10) {
        return json({ error: "invalid_activation_input_password_min_10" }, 400);
      }
      const { data: member, error: memberError } = await admin.from("fc_members")
        .select("member_id,username,name,status,auth_user_id")
        .eq("username", username).maybeSingle();
      if (memberError || !member || member.status !== "Aktif" || member.auth_user_id) {
        return json({ error: "member_not_eligible" }, 409);
      }

      const email = authEmail(username);
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { family_colony_username: username },
      });
      if (createError || !created.user) return json({ error: "account_creation_failed" }, 409);

      const { data: linked, error: linkError } = await admin.rpc("fc_consume_member_activation", {
        p_username: username,
        p_code_hash: await sha256(code),
        p_auth_user_id: created.user.id,
      });
      if (linkError || !linked?.length) {
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: "activation_code_invalid_expired_or_used" }, 409);
      }
      return json({ ok: true, username, message: "account_activated" });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (_error) {
    return json({ error: "invalid_request" }, 400);
  }
});
