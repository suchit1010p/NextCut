FROM node:22-alpine

# Create app directory
WORKDIR /app

# Install app dependencies
COPY package*.json ./

RUN npm install

# Bundle app source | Copy the rest of the application code
COPY . .

# Expose the port the app runs on (assuming your app runs on port 8000)
EXPOSE 8000

# Start the app
CMD ["npm", "start"]

