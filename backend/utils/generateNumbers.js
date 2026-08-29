const Settings = require('../models/Settings');
const Challan = require('../models/Challan');
const Billing = require('../models/Billing');
const Quotation = require('../models/Quotation');
const Barcode = require('../models/Barcode');

/**
 * Atomically increment and return the next formatted number for a given config key.
 * Ensures uniqueness against database records.
 */
async function generateNumber(licenceId, configKey) {
  const field = `${configKey}.nextNumber`;
  
  while (true) {
    const settings = await Settings.findOneAndUpdate(
      { licenceId },
      { $inc: { [field]: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const config = settings ? settings[configKey] : (new Settings()).toObject()[configKey];
    const number = String(config.nextNumber).padStart(config.padLength, '0');
    const formatted = `${config.prefix}${config.separator}${number}${config.suffix || ''}`;

    // Check global uniqueness across MongoDB collection
    let exists = false;
    if (configKey === 'challanNumberConfig') {
      exists = await Challan.exists({ challanNumber: formatted });
    } else if (configKey === 'invoiceNumberConfig') {
      exists = await Billing.exists({ invoiceNumber: formatted });
    } else if (configKey === 'quotationNumberConfig') {
      exists = await Quotation.exists({ quotationNumber: formatted });
    } else if (configKey === 'barcodeConfig') {
      exists = await Barcode.exists({ barcodeNumber: formatted });
    }

    if (!exists) {
      return formatted;
    }
  }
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
