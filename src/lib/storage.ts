/**
 * Storage service for managing localStorage operations
 * Handles data persistence with error handling and validation
 */

// Storage keys for different data types
export const STORAGE_KEYS = {
  TRANSACTIONS: 'finance_transactions',
  ACCOUNTS: 'finance_accounts',
  BUDGETS: 'finance_budgets',
  CATEGORIES: 'finance_categories',
  SETTINGS: 'finance_settings',
  DATA_VERSION: 'finance_data_version',
} as const;

// Current data version for migration purposes
const CURRENT_DATA_VERSION = '1.0.0';

/**
 * Generic function to save data to localStorage
 */
export function saveToStorage<T>(key: string, data: T): boolean {
  try {
    if (typeof window === 'undefined') {
      console.warn('localStorage not available in server environment');
      return false;
    }

    const serializedData = JSON.stringify(data);
    localStorage.setItem(key, serializedData);
    
    // Update data version
    localStorage.setItem(STORAGE_KEYS.DATA_VERSION, CURRENT_DATA_VERSION);
    
    return true;
  } catch (error) {
    console.error(`Failed to save data to localStorage for key: ${key}`, error);
    return false;
  }
}

/**
 * Generic function to retrieve data from localStorage
 */
export function getFromStorage<T>(key: string, defaultValue: T): T {
  try {
    if (typeof window === 'undefined') {
      console.warn('localStorage not available in server environment');
      return defaultValue;
    }

    const item = localStorage.getItem(key);
    
    if (item === null) {
      return defaultValue;
    }

    const parsedData = JSON.parse(item);
    return parsedData as T;
  } catch (error) {
    console.error(`Failed to retrieve data from localStorage for key: ${key}`, error);
    return defaultValue;
  }
}

/**
 * Remove specific item from localStorage
 */
export function removeFromStorage(key: string): boolean {
  try {
    if (typeof window === 'undefined') {
      console.warn('localStorage not available in server environment');
      return false;
    }

    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Failed to remove data from localStorage for key: ${key}`, error);
    return false;
  }
}

/**
 * Clear all finance app data from localStorage
 */
export function clearStorage(): boolean {
  try {
    if (typeof window === 'undefined') {
      console.warn('localStorage not available in server environment');
      return false;
    }

    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
    
    return true;
  } catch (error) {
    console.error('Failed to clear localStorage', error);
    return false;
  }
}

/**
 * Check if localStorage is available
 */
export function isStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined') {
      return false;
    }

    const testKey = '__storage_test__';
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get current data version
 */
export function getDataVersion(): string {
  return getFromStorage(STORAGE_KEYS.DATA_VERSION, '0.0.0');
}

/**
 * Check if data migration is needed
 */
export function needsMigration(): boolean {
  const currentVersion = getDataVersion();
  return currentVersion !== CURRENT_DATA_VERSION;
}

/**
 * Migrate data to current version
 */
export function migrateData(): boolean {
  try {
    const currentVersion = getDataVersion();
    
    if (currentVersion === CURRENT_DATA_VERSION) {
      return true; // No migration needed
    }

    console.log(`Migrating data from version ${currentVersion} to ${CURRENT_DATA_VERSION}`);

    // Add migration logic here as needed for future versions
    // For now, just update the version
    saveToStorage(STORAGE_KEYS.DATA_VERSION, CURRENT_DATA_VERSION);
    
    return true;
  } catch (error) {
    console.error('Failed to migrate data', error);
    return false;
  }
}

/**
 * Export all data for backup purposes
 */
export function exportData(): string | null {
  try {
    if (!isStorageAvailable()) {
      return null;
    }

    const data: Record<string, any> = {};
    
    Object.values(STORAGE_KEYS).forEach(key => {
      const item = localStorage.getItem(key);
      if (item !== null) {
        try {
          data[key] = JSON.parse(item);
        } catch {
          data[key] = item; // Store as string if not JSON
        }
      }
    });

    return JSON.stringify(data, null, 2);
  } catch (error) {
    console.error('Failed to export data', error);
    return null;
  }
}

/**
 * Import data from backup
 */
export function importData(jsonData: string): boolean {
  try {
    if (!isStorageAvailable()) {
      return false;
    }

    const data = JSON.parse(jsonData);
    
    // Validate that the data contains expected keys
    const hasValidKeys = Object.keys(STORAGE_KEYS).some(key => 
      data.hasOwnProperty(STORAGE_KEYS[key as keyof typeof STORAGE_KEYS])
    );
    
    if (!hasValidKeys) {
      throw new Error('Invalid data format');
    }

    // Clear existing data
    clearStorage();

    // Import new data
    Object.entries(data).forEach(([key, value]) => {
      if (Object.values(STORAGE_KEYS).includes(key as any)) {
        localStorage.setItem(key, JSON.stringify(value));
      }
    });

    // Ensure data version is set
    if (!data[STORAGE_KEYS.DATA_VERSION]) {
      saveToStorage(STORAGE_KEYS.DATA_VERSION, CURRENT_DATA_VERSION);
    }

    return true;
  } catch (error) {
    console.error('Failed to import data', error);
    return false;
  }
}

/**
 * Get storage usage information
 */
export function getStorageInfo(): {
  used: number;
  available: number;
  percentage: number;
} {
  try {
    if (!isStorageAvailable()) {
      return { used: 0, available: 0, percentage: 0 };
    }

    let used = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        used += localStorage[key].length + key.length;
      }
    }

    // Estimate available space (most browsers have ~5-10MB limit)
    const estimated = 5 * 1024 * 1024; // 5MB in bytes
    const available = Math.max(0, estimated - used);
    const percentage = (used / estimated) * 100;

    return {
      used,
      available,
      percentage: Math.min(100, percentage)
    };
  } catch (error) {
    console.error('Failed to get storage info', error);
    return { used: 0, available: 0, percentage: 0 };
  }
}