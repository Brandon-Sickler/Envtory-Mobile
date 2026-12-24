import { PowerSyncBackendConnector, CommonPowerSyncDatabase } from '@powersync/react-native';

/**
 * AppConnector manages the connection between the local op-sqlite offline database and
 * the remote Spring Boot server.
 */
export class AppConnector implements PowerSyncBackendConnector {
  private readonly SPRING_BOOT_BASE_URL = 'http://10.0.0.32:8080/api';

  // 1st step: Fetch a fresh, short-lived JWT from Spring Boot to authenticate with PowerSync
  async fetchCredentials() {
    const response = await fetch(`${this.SPRING_BOOT_BASE_URL}/auth/powersync-token`);
    if (!response.ok) {
      throw new Error(`Failed to fetch PowerSync token (${response.status})`);
    }
    const { endpoint, token } = await response.json();
    return { endpoint, token };
  }

  // 2nd step: Upload local changes to the Spring Boot backend
  async uploadData(database: CommonPowerSyncDatabase) {
    // Get the next batch of offline changes from the local queue
    const transaction = await database.getNextCrudTransaction();
    if (!transaction) return;

    const { token } = await this.fetchCredentials();

    try {
      // Loop through every insert, update, or delete the user made
      for (const operation of transaction.crud) {
        const { op, table, opData, id } = operation;

        let endpoint = `${this.SPRING_BOOT_BASE_URL}/${table}`;
        let method = '';
        let body = opData ? JSON.stringify({ id, ...opData }) : null;

        /**
         * Custom routing interceptor:
         * Spring Boot uses nested routes for boards to enforce strict relational boundaries.
         * This intercepts flat lumber_boards operations and formats them to /api/runs/{runId}/boards.
         */
        if (table === 'lumber_boards') {
          endpoint = opData?.run_id
            ? `${this.SPRING_BOOT_BASE_URL}/runs/${opData.run_id}/boards`
            : `${this.SPRING_BOOT_BASE_URL}/boards`;
        } else if (table === 'lumber_bundles') {
          endpoint = `${this.SPRING_BOOT_BASE_URL}/bundles`;
        } else if (table === 'run_grades_allowed' && opData?.run_id) {
          endpoint = `${this.SPRING_BOOT_BASE_URL}/runs/${opData.run_id}/grades`;
        } else if (table === 'run_species_allowed' && opData?.run_id) {
          endpoint = `${this.SPRING_BOOT_BASE_URL}/runs/${opData.run_id}/species`;
        } else if (table === 'run_thicknesses_allowed' && opData?.run_id) {
          endpoint = `${this.SPRING_BOOT_BASE_URL}/runs/${opData.run_id}/thicknesses`;
        } else if (
          table === 'lumber_bundle_lengths_included' &&
          opData?.lumber_bundle_id
        ) {
          endpoint = `${this.SPRING_BOOT_BASE_URL}/bundles/${opData.lumber_bundle_id}/lengths`;
        }

        // Map PowerSync's offline operation to the correct HTTP method
        if (op === 'PUT') {
          method = 'POST'; // New records
        } else if (op === 'PATCH') {
          method = 'PUT'; // Updates
          endpoint = `${endpoint}/${id}`;
        } else if (op === 'DELETE') {
          method = 'DELETE'; // Deletions
          endpoint = `${endpoint}/${id}`;
        }

        console.log(`Syncing ${method} ${endpoint} ->`, body);

        // Send the request to the Spring Boot server
        const response = await fetch(endpoint, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: method !== 'DELETE' ? body : undefined,
        });

        if (!response.ok) {
          const errorBody = await response.text();
          throw new Error(
            `Spring Boot rejected ${method} on ${table} (${response.status}): ${errorBody}`
          );
        }
      }

      await transaction.complete();
    } catch (error) {
      console.error('Upload failed, PowerSync will retry automatically:', error);
      throw error;
    }
  }
}