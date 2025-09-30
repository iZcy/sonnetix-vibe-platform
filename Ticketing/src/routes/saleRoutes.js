const express = require('express');
const saleController = require('../controllers/saleController');
const { validate, rateLimiter } = require('../middleware/validation');
const {
  createSaleSchema,
  refundSaleSchema,
  salesReportSchema,
  revenueReportSchema
} = require('../validators/saleValidators');

const router = express.Router();

router.post('/',
  rateLimiter(50, 60000),
  validate(createSaleSchema, 'body'),
  saleController.createSale
);

router.get('/',
  saleController.getSales
);

router.get('/buyer/:buyer_id',
  saleController.getSalesByBuyer
);

router.get('/ticket/:ticket_id',
  saleController.getSalesByTicket
);

router.get('/event/:event_id',
  saleController.getSalesByEvent
);

router.get('/event/:event_id/statistics',
  saleController.getEventSalesStatistics
);

router.get('/reports/sales',
  validate(salesReportSchema, 'query'),
  saleController.getSalesReport
);

router.get('/reports/statistics',
  validate(salesReportSchema, 'query'),
  saleController.getSalesStatistics
);

router.get('/reports/revenue',
  validate(revenueReportSchema, 'query'),
  saleController.getRevenueReport
);

router.get('/:id',
  saleController.getSaleById
);

router.post('/:id/refund',
  validate(refundSaleSchema, 'body'),
  saleController.refundSale
);

module.exports = router;