import { useDisableUser } from "../hooks/useDisableUser";
import type { DisableUserStatus } from "../types/userAdmin.types";

/**
 * Platform Admin control wired to {@code POST /api/v1/admin/users/{id}/disable}.
 */
export function UserLifecycleCard() {
  const {
    userIdInput,
    setUserIdInput,
    status,
    setStatus,
    isSubmitting,
    errorMsg,
    result,
    handleSubmit,
    clearFeedback,
  } = useDisableUser();

  return (
    <section className="ops-card">
      <div className="ops-card-h">
        <h3>User lifecycle (Admin)</h3>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="ops-bar"
        style={{ margin: 0, alignItems: "flex-end" }}
      >
        <label className="ops-fld" style={{ minWidth: "240px", flex: "1 1 240px" }}>
          <span>User ID or Keycloak ID</span>
          <input
            type="text"
            value={userIdInput}
            onChange={(e) => {
              setUserIdInput(e.target.value);
              clearFeedback();
            }}
            placeholder="e.g. 1 or Keycloak UUID"
            required
          />
        </label>

        <label className="ops-fld">
          <span>Target status</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as DisableUserStatus);
              clearFeedback();
            }}
          >
            <option value="FROZEN">FROZEN</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="ops-btn d"
        >
          {isSubmitting ? "Disabling..." : "Disable user"}
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="ops-notice"
          style={{
            marginTop: "12px",
            marginBottom: 0,
            borderColor: "var(--bad)",
            color: "var(--bad)",
          }}
        >
          {errorMsg}
        </div>
      )}

      {result && (
        <div
          role="status"
          className="ops-notice"
          style={{
            marginTop: "12px",
            marginBottom: 0,
            borderColor: "var(--ok)",
            color: "var(--ok)",
          }}
        >
          <div>
            <b>{result.username}</b> ({result.status}) — Keycloak enabled:{" "}
            {String(result.keycloakEnabled)}
          </div>
          {result.message && <div className="small">{result.message}</div>}
        </div>
      )}

      <p className="ops-card-f">
        Calls <code>POST /api/v1/admin/users/{"{id}"}/disable</code>. Restricted
        to <code>PLATFORM_ADMIN</code> in the staff realm.
      </p>
    </section>
  );
}

export default UserLifecycleCard;
