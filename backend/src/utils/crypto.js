import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

function getEncryptionKey() {
    const keyString = process.env.HABIT_ENCRYPTION_KEY || 'default-fallback-key-should-be-changed-in-production';
    return crypto.createHash('sha256').update(keyString).digest();
}

/**
 * Encrypts a string using AES-256-GCM.
 * @param {string} text - The plain text to encrypt.
 * @returns {string} The encrypted representation formatted as iv:tag:ciphertext.
 */
export function encrypt(text) {
    if (!text || typeof text !== 'string') {
        return text;
    }

    try {
        const iv = crypto.randomBytes(IV_LENGTH);
        const key = getEncryptionKey();
        const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        const tag = cipher.getAuthTag();

        return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted}`;
    } catch (error) {
        console.error("Encryption error:", error);
        return text;
    }
}

/**
 * Decrypts a string using AES-256-GCM.
 * If the string is not in the encrypted format or decryption fails, 
 * it returns the original string (ensuring backward compatibility).
 * @param {string} encryptedText - The text to decrypt.
 * @returns {string} The decrypted plain text.
 */
export function decrypt(encryptedText) {
    if (!encryptedText || typeof encryptedText !== 'string') {
        return encryptedText;
    }

    const parts = encryptedText.split(':');
    if (parts.length !== 3) {
        // Return original if format is not iv:tag:ciphertext (likely plain text)
        return encryptedText;
    }

    const [ivHex, tagHex, encryptedHex] = parts;

    // Fast validation: IV hex length should be 24 (12 bytes), Tag hex length should be 32 (16 bytes)
    if (ivHex.length !== 24 || tagHex.length !== 32) {
        return encryptedText;
    }

    try {
        const iv = Buffer.from(ivHex, 'hex');
        const tag = Buffer.from(tagHex, 'hex');
        const encrypted = Buffer.from(encryptedHex, 'hex');
        const key = getEncryptionKey();

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(tag);

        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    } catch (error) {
        // Decryption failed (e.g. key mismatch, or not actually encrypted GCM text).
        // Fallback to original text for robustness and backward compatibility.
        return encryptedText;
    }
}
