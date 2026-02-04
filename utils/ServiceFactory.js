/**
 * ServiceFactory - On-demand service loading and management
 * 
 * RESPONSIBILITY: Load and manage platform services efficiently
 * - Only one service in memory at a time (memory optimization)
 * - Dynamic service switching based on platform requirements
 * - Proper cleanup of previous services
 */

const logger = require('./Logger');

class ServiceFactory {
    constructor() {
        this.logger = logger;
        this.currentService = null;
        this.currentPlatform = null;
        this.loadingPromise = null; // Track loading promise for concurrent requests
        this.serviceStats = {
            totalLoads: 0,
            totalCleanups: 0,
            currentLoadTime: null
        };
    }

    /**
     * Get service instance for specified platform
     * Implements on-demand loading with cleanup of previous service
     * 
     * @param {string} platform - Platform name ('instagram', 'facebook', 'youtube')
     * @returns {Promise<Object>} Service instance
     */
    async getService(platform) {
        try {
            // Validate platform
            if (!this._isValidPlatform(platform)) {
                throw new Error(`Unsupported platform: ${platform}`);
            }

            // Return current service if same platform
            if (this.currentPlatform === platform && this.currentService) {
                this.logger.debug(`Reusing existing ${platform} service`);
                return this.currentService;
            }

            // If already loading any platform, wait for it to complete
            if (this.loadingPromise) {
                this.logger.debug(`Waiting for loading to complete before loading ${platform}`);
                await this.loadingPromise;
                // After loading completes, check if we need to proceed or can reuse
                if (this.currentPlatform === platform && this.currentService) {
                    this.logger.debug(`Reusing newly loaded ${platform} service`);
                    return this.currentService;
                }
            }

            // Create loading promise to prevent concurrent loads
            this.loadingPromise = this._loadServiceWithCleanup(platform);
            const result = await this.loadingPromise;
            this.loadingPromise = null;
            
            return result;

        } catch (error) {
            this.loadingPromise = null;
            this.logger.error(`Failed to get ${platform} service`, {
                platform,
                error: error.message,
                stack: error.stack
            });
            throw error;
        }
    }

    /**
     * Get currently active service information
     * @returns {Object|null} Current service info or null if none active
     */
    getCurrentServiceInfo() {
        if (!this.currentService) {
            return null;
        }

        return {
            platform: this.currentPlatform,
            status: this.currentService.getStatus ? this.currentService.getStatus() : 'unknown',
            loadTime: this.serviceStats.currentLoadTime
        };
    }

    /**
     * Cleanup all services and reset factory
     * @returns {Promise<void>}
     */
    async cleanup() {
        try {
            if (this.currentService) {
                await this._cleanupCurrentService();
            }

            this.logger.info('ServiceFactory cleanup completed', {
                totalLoads: this.serviceStats.totalLoads,
                totalCleanups: this.serviceStats.totalCleanups
            });

            // Reset state
            this._resetState();

        } catch (error) {
            this.logger.error('ServiceFactory cleanup failed', {
                error: error.message,
                stack: error.stack
            });
            throw error;
        }
    }

    /**
     * Get factory statistics for monitoring
     * @returns {Object}
     */
    getStats() {
        return {
            ...this.serviceStats,
            currentPlatform: this.currentPlatform,
            hasActiveService: !!this.currentService
        };
    }

    /**
     * Load service with cleanup of previous service
     * @private
     * @param {string} platform - Platform name
     * @returns {Promise<Object>} Service instance
     */
    async _loadServiceWithCleanup(platform) {
        // Cleanup previous service if exists
        if (this.currentService) {
            await this._cleanupCurrentService();
        }

        // Load new service on-demand
        const startTime = Date.now();
        this.currentService = await this._loadService(platform);
        this.currentPlatform = platform;
        
        // Update statistics
        this.serviceStats.totalLoads++;
        this.serviceStats.currentLoadTime = Date.now() - startTime;

        // Initialize the service
        await this.currentService.initialize();

        this.logger.info(`${platform} service loaded and initialized`, {
            platform,
            loadTime: this.serviceStats.currentLoadTime,
            totalLoads: this.serviceStats.totalLoads
        });

        return this.currentService;
    }

    /**
     * Load service instance for specified platform
     * @private
     * @param {string} platform - Platform name
     * @returns {Promise<Object>} Service instance
     */
    async _loadService(platform) {
        switch (platform.toLowerCase()) {
            case 'instagram':
                const InstagramService = require("../Services/InstagramService.js");
                return new InstagramService();
            case 'facebook':
                throw new Error('Facebook service not implemented yet.');
            
            case 'youtube':
                throw new Error('YouTube service not implemented yet.');

            default:
                throw new Error(`Unknown platform service: ${platform}.`);
        }
    }

    /**
     * Cleanup current service instance
     * @private
     * @returns {Promise<void>}
     */
    async _cleanupCurrentService() {
        if (!this.currentService) {
            return;
        }

        try {
            this.logger.debug(`Cleaning up ${this.currentPlatform} service`);
            
            // Call service's cleanup method if available
            if (typeof this.currentService.cleanup === 'function') {
                await this.currentService.cleanup();
            }

            // Update statistics
            this.serviceStats.totalCleanups++;

            this.logger.info(`${this.currentPlatform} service cleaned up successfully`);

        } catch (error) {
            this.logger.warn(`Error during ${this.currentPlatform} service cleanup`, {
                error: error.message
            });
        } finally {
            // Always reset references
            this.currentService = null;
            this.currentPlatform = null;
        }
    }

    /**
     * Validate if platform is supported
     * @private
     * @param {string} platform - Platform name
     * @returns {boolean}
     */
    _isValidPlatform(platform) {
        if (!platform || typeof platform !== 'string') {
            return false;
        }
        const supportedPlatforms = ['instagram', 'facebook', 'youtube'];
        return supportedPlatforms.includes(platform.toLowerCase());
    }

    /**
     * Reset factory state
     * @private
     */
    _resetState() {
        this.currentService = null;
        this.currentPlatform = null;
        this.loadingPromise = null;
        // Keep stats for monitoring but reset current state
        this.serviceStats.currentLoadTime = null;
    }
}

module.exports = ServiceFactory;