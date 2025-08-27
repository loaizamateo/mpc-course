import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

// Create server instance
const server = new McpServer({
  name: "calculadoramcp",
  version: "1.0.0",
});

server.tool(
  "get_weather",
  "Get weather for a location",
  {
    location: z.string().describe("Location to get weather for, e.g., city name, state, or coordinates"),
  },
  async ({ location }) => {
    if (!location) {
      return {
        content: [
          {
            type: "text",
            text: "Location is required.",
          },
        ],
      };
    }

    // mock weather data
    const conditions = [ "Sunny", "Rainy", "Cloudy", "Snowy" ];
    const weather = {
      location: location,
      temperature: `${Math.floor(Math.random() * 80) + 10}°F`,
      condition: conditions[Math.floor(Math.random() * conditions.length)],
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(weather),
        },
      ],
    };
  }
);

server.tool(
  "add",
  "Add two numbers",
  {
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  },
  async ({ a, b }) => {
    return {
      content: [
        {
          type: "text",
          text: `The sum of ${a} and ${b} is ${a + b}`,
        },
      ],
    };
  }
);

server.tool(
  "subtract",
  "Subtract two numbers",
  {
    a: z.number().describe("Minuend"),
    b: z.number().describe("Subtrahend"),
  },
  async ({ a, b }) => {
    return {
      content: [
        {
          type: "text",
          text: `The result of ${a} minus ${b} is ${a - b}`,
        },
      ],
    };
  }
);

server.tool(
  "multiply",
  "Multiply two numbers",
  {
    a: z.number().describe("First factor"),
    b: z.number().describe("Second factor"),
  },
  async ({ a, b }) => {
    return {
      content: [
        {
          type: "text",
          text: `The product of ${a} and ${b} is ${a * b}`,
        },
      ],
    };
  }
);

server.tool(
  "divide",
  "Divide two numbers",
  {
    a: z.number().describe("Dividend"),
    b: z.number().describe("Divisor"),
  },
  async ({ a, b }) => {
    if (b === 0) {
      return {
        content: [
          {
            type: "text",
            text: "Error: Division by zero is not allowed.",
          },
        ],
      };
    }
    return {
      content: [
        {
          type: "text",
          text: `The result of ${a} divided by ${b} is ${a / b}`,
        },
      ],
    };
  }
);

export { server };