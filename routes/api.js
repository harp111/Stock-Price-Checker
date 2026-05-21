'use strict';

const axios = require('axios');
const crypto = require('crypto');

const stockLikes = {};

function hashIp(ip) {
  return crypto
    .createHash('sha256')
    .update(ip)
    .digest('hex');
}

async function getStockPrice(stock) {
  const response = await axios.get(
    `https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${stock}/quote`
  );

  return response.data.latestPrice;
}

module.exports = function (app) {

  app.get('/api/stock-prices', async function (req, res) {

    try {

      const stock = req.query.stock;
      const like = req.query.like;

      const ipHash = hashIp(req.ip);

      // ===== 1 STOCK =====
      if (!Array.isArray(stock)) {

        const symbol = stock.toUpperCase();
        const price = await getStockPrice(symbol);

        if (!stockLikes[symbol]) {
          stockLikes[symbol] = {
            likes: []
          };
        }

        if (like === 'true') {
          if (!stockLikes[symbol].likes.includes(ipHash)) {
            stockLikes[symbol].likes.push(ipHash);
          }
        }

        return res.json({
          stockData: {
            stock: symbol,
            price: price,
            likes: stockLikes[symbol].likes.length
          }
        });
      }

      // ===== 2 STOCK =====

      const [stock1, stock2] = stock.map(s => s.toUpperCase());

      const [price1, price2] = await Promise.all([
        getStockPrice(stock1),
        getStockPrice(stock2)
      ]);

      [stock1, stock2].forEach(symbol => {
        if (!stockLikes[symbol]) {
          stockLikes[symbol] = {
            likes: []
          };
        }

        if (like === 'true') {
          if (!stockLikes[symbol].likes.includes(ipHash)) {
            stockLikes[symbol].likes.push(ipHash);
          }
        }
      });

      const likes1 = stockLikes[stock1].likes.length;
      const likes2 = stockLikes[stock2].likes.length;

      return res.json({
        stockData: [
          {
            stock: stock1,
            price: price1,
            rel_likes: likes1 - likes2
          },
          {
            stock: stock2,
            price: price2,
            rel_likes: likes2 - likes1
          }
        ]
      });

    } catch (error) {
      return res.status(500).json({
        error: 'Something went wrong'
      });
    }
  });
};