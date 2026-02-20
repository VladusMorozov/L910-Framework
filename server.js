const fs = require('fs').promises;
const path = require('path');
const { createApp } = require('./framework');
const bodyParser = require('./bodyParser');

const app = createApp();
const PORT = process.env.PORT || 3000;

app.use(bodyParser);

async function readJSONFile(filename) {
  try {
    const filePath = path.join(__dirname, filename);
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    throw new Error(`Ошибка чтения файла ${filename}: ${error.message}`);
  }
}

async function writeJSONFile(filename, data) {
  try {
    const filePath = path.join(__dirname, filename);
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    throw new Error(`Ошибка записи файла ${filename}: ${error.message}`);
  }
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function getCurrentDateTime() {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 || 12;
  return `${month}/${day}/${year}, ${hours12}:${minutes}:${seconds} ${ampm}`;
}


app.get('/cars', async (req, res) => {
  try {
    const data = await readJSONFile('cars.json');
    res.json(data.cars);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/cars/:id', async (req, res) => {
  try {
    const data = await readJSONFile('cars.json');
    const car = data.cars.find(c => c.id === req.params.id);
    
    if (!car) {
      return res.status(404).json({ error: 'Автомобиль не найден' });
    }
    
    res.json(car);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/cars', async (req, res) => {
  try {
    const data = await readJSONFile('cars.json');
    
    if (!req.body || Object.keys(req.body).length === 0) {
      const brands = ['Toyota', 'BMW', 'Mercedes-Benz', 'Audi', 'Volkswagen', 'Ford', 'Honda'];
      const models = ['Camry', 'X5', 'C-Class', 'A4', 'Golf', 'Focus', 'Civic'];
      const features = ['Автопилот', 'Подогрев сидений', 'Камера заднего вида', 'Bluetooth', 'Панорамная крыша', 'Полный привод'];
      
      req.body = {
        brand: brands[Math.floor(Math.random() * brands.length)],
        model: models[Math.floor(Math.random() * models.length)],
        year: 2020 + Math.floor(Math.random() * 5),
        price: Math.floor(Math.random() * 5000000) + 1000000,
        isAvailable: Math.random() > 0.5,
        features: features.sort(() => 0.5 - Math.random()).slice(0, Math.floor(Math.random() * 4) + 1)
      };
    }
    
    const newCar = {
      id: generateUUID(),
      brand: req.body.brand || 'Unknown',
      model: req.body.model || 'Unknown',
      year: req.body.year || new Date().getFullYear(),
      price: req.body.price || 0,
      isAvailable: req.body.isAvailable !== undefined ? req.body.isAvailable : true,
      features: req.body.features || [],
      createdAt: getCurrentDateTime()
    };
    
    data.cars.push(newCar);
    await writeJSONFile('cars.json', data);
    
    res.status(201).json(newCar);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/cars/:id', async (req, res) => {
  try {
    const data = await readJSONFile('cars.json');
    const carIndex = data.cars.findIndex(c => c.id === req.params.id);
    
    if (carIndex === -1) {
      return res.status(404).json({ error: 'Автомобиль не найден' });
    }
    
    if (!req.body || Object.keys(req.body).length === 0) {
      const brands = ['Toyota', 'BMW', 'Mercedes-Benz', 'Audi', 'Volkswagen'];
      const models = ['Camry', 'X5', 'C-Class', 'A4', 'Golf'];
      const features = ['Автопилот', 'Подогрев сидений', 'Камера заднего вида'];
      
      req.body = {
        brand: brands[Math.floor(Math.random() * brands.length)],
        model: models[Math.floor(Math.random() * models.length)],
        year: 2020 + Math.floor(Math.random() * 5),
        price: Math.floor(Math.random() * 5000000) + 1000000,
        isAvailable: Math.random() > 0.5,
        features: features.sort(() => 0.5 - Math.random()).slice(0, 3)
      };
    }
    
    data.cars[carIndex] = {
      id: req.params.id,
      brand: req.body.brand,
      model: req.body.model,
      year: req.body.year,
      price: req.body.price,
      isAvailable: req.body.isAvailable,
      features: req.body.features,
      createdAt: data.cars[carIndex].createdAt
    };
    
    await writeJSONFile('cars.json', data);
    res.json(data.cars[carIndex]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/cars/:id', async (req, res) => {
  try {
    const data = await readJSONFile('cars.json');
    const carIndex = data.cars.findIndex(c => c.id === req.params.id);
    
    if (carIndex === -1) {
      return res.status(404).json({ error: 'Автомобиль не найден' });
    }
    
    if (!req.body || Object.keys(req.body).length === 0) {
      const fields = ['price', 'isAvailable', 'year'];
      const randomField = fields[Math.floor(Math.random() * fields.length)];
      
      if (randomField === 'price') {
        req.body = { price: Math.floor(Math.random() * 5000000) + 1000000 };
      } else if (randomField === 'isAvailable') {
        req.body = { isAvailable: Math.random() > 0.5 };
      } else {
        req.body = { year: 2020 + Math.floor(Math.random() * 5) };
      }
    }
    
    Object.keys(req.body).forEach(key => {
      if (key !== 'id' && key !== 'createdAt') {
        data.cars[carIndex][key] = req.body[key];
      }
    });
    
    await writeJSONFile('cars.json', data);
    res.json(data.cars[carIndex]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/cars/:id', async (req, res) => {
  try {
    const data = await readJSONFile('cars.json');
    const carIndex = data.cars.findIndex(c => c.id === req.params.id);
    
    if (carIndex === -1) {
      return res.status(404).json({ error: 'Автомобиль не найден' });
    }
    
    data.cars.splice(carIndex, 1);
    await writeJSONFile('cars.json', data);
    
    res.json({ message: 'Автомобиль успешно удален' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/dealerships', async (req, res) => {
  try {
    const data = await readJSONFile('dealerships.json');
    res.json(data.dealerships);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/dealerships/:id', async (req, res) => {
  try {
    const data = await readJSONFile('dealerships.json');
    const dealership = data.dealerships.find(d => d.id === req.params.id);
    
    if (!dealership) {
      return res.status(404).json({ error: 'Дилерский центр не найден' });
    }
    
    res.json(dealership);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/dealerships', async (req, res) => {
  try {
    const data = await readJSONFile('dealerships.json');
    
      if (!req.body || Object.keys(req.body).length === 0) {
      const names = ['АвтоМир', 'Премиум Авто', 'АвтоСервис Плюс', 'АвтоГарант', 'АвтоПремиум'];
      const addresses = ['г. Москва, ул. Ленинградская, д. 15', 'г. Санкт-Петербург, пр. Невский, д. 100', 'г. Казань, ул. Баумана, д. 45'];
      const services = ['Продажа новых авто', 'Trade-in', 'Сервисное обслуживание', 'Гарантия', 'Лизинг', 'Шиномонтаж'];
      
      req.body = {
        name: names[Math.floor(Math.random() * names.length)],
        address: addresses[Math.floor(Math.random() * addresses.length)],
        capacity: Math.floor(Math.random() * 50) + 20,
        isOpen: Math.random() > 0.3,
        services: services.sort(() => 0.5 - Math.random()).slice(0, Math.floor(Math.random() * 4) + 2)
      };
    }
    
    const newDealership = {
      id: generateUUID(),
      name: req.body.name || 'Unknown',
      address: req.body.address || 'Unknown',
      capacity: req.body.capacity || 0,
      isOpen: req.body.isOpen !== undefined ? req.body.isOpen : true,
      services: req.body.services || [],
      establishedDate: getCurrentDateTime()
    };
    
    data.dealerships.push(newDealership);
    await writeJSONFile('dealerships.json', data);
    
    res.status(201).json(newDealership);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/dealerships/:id', async (req, res) => {
  try {
    const data = await readJSONFile('dealerships.json');
    const dealershipIndex = data.dealerships.findIndex(d => d.id === req.params.id);
    
    if (dealershipIndex === -1) {
      return res.status(404).json({ error: 'Дилерский центр не найден' });
    }
    
    if (!req.body || Object.keys(req.body).length === 0) {
      const names = ['АвтоМир', 'Премиум Авто', 'АвтоСервис Плюс'];
      const addresses = ['г. Москва, ул. Ленинградская, д. 15', 'г. Санкт-Петербург, пр. Невский, д. 100'];
      const services = ['Продажа новых авто', 'Trade-in', 'Сервисное обслуживание'];
      
      req.body = {
        name: names[Math.floor(Math.random() * names.length)],
        address: addresses[Math.floor(Math.random() * addresses.length)],
        capacity: Math.floor(Math.random() * 50) + 20,
        isOpen: Math.random() > 0.5,
        services: services.sort(() => 0.5 - Math.random()).slice(0, 3)
      };
    }
    
    data.dealerships[dealershipIndex] = {
      id: req.params.id,
      name: req.body.name,
      address: req.body.address,
      capacity: req.body.capacity,
      isOpen: req.body.isOpen,
      services: req.body.services,
      establishedDate: data.dealerships[dealershipIndex].establishedDate
    };
    
    await writeJSONFile('dealerships.json', data);
    res.json(data.dealerships[dealershipIndex]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/dealerships/:id', async (req, res) => {
  try {
    const data = await readJSONFile('dealerships.json');
    const dealershipIndex = data.dealerships.findIndex(d => d.id === req.params.id);
    
    if (dealershipIndex === -1) {
      return res.status(404).json({ error: 'Дилерский центр не найден' });
    }
    
    if (!req.body || Object.keys(req.body).length === 0) {
      const fields = ['capacity', 'isOpen'];
      const randomField = fields[Math.floor(Math.random() * fields.length)];
      
      if (randomField === 'capacity') {
        req.body = { capacity: Math.floor(Math.random() * 50) + 20 };
      } else {
        req.body = { isOpen: Math.random() > 0.5 };
      }
    }
    
    Object.keys(req.body).forEach(key => {
      if (key !== 'id' && key !== 'establishedDate') {
        data.dealerships[dealershipIndex][key] = req.body[key];
      }
    });
    
    await writeJSONFile('dealerships.json', data);
    res.json(data.dealerships[dealershipIndex]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/dealerships/:id', async (req, res) => {
  try {
    const data = await readJSONFile('dealerships.json');
    const dealershipIndex = data.dealerships.findIndex(d => d.id === req.params.id);
    
    if (dealershipIndex === -1) {
      return res.status(404).json({ error: 'Дилерский центр не найден' });
    }
    
    data.dealerships.splice(dealershipIndex, 1);
    await writeJSONFile('dealerships.json', data);
    
    res.json({ message: 'Дилерский центр успешно удален' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT);