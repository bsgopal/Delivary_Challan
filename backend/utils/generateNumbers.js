const Settings = require('../models/Settings');

/**
 * Atomically increment and return the next formatted number for a given config key.
 * Uses MongoDB findOneAndUpdate for thread-safe sequence generation.
 */
async function generateNumber(licenceId, configKey) {
  const field = `${configKey}.nextNumber`;
  const settings = await Settings.findOneAndUpdate(
    { licenceId },
    { $inc: { [field]: 1 } },
    { new: false, upsert: true, setDefaultsOnInsert: true } // return OLD doc (pre-increment)
  );

  // If settings was just created, we use the default values from the schema
  const config = settings ? settings[configKey] : (new Settings()).toObject()[configKey];
  const number = String(config.nextNumber).padStart(config.padLength, '0');
  return `${config.prefix}${config.separator}${number}${config.suffix || ''}`;
}

const generateChallanNumber = (licenceId) => generateNumber(licenceId, 'challanNumberConfig');
const generateInvoiceNumber = (licenceId) => generateNumber(licenceId, 'invoiceNumberConfig');
const generateQuotationNumber = (licenceId) => generateNumber(licenceId, 'quotationNumberConfig');
const generateBarcodeNumber = (licenceId) => generateNumber(licenceId, 'barcodeConfig');

module.exports = {
  generateChallanNumber,
  generateInvoiceNumber,
  generateQuotationNumber,
  generateBarcodeNumber
};
