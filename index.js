const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

const Stripe = require("stripe");
const stripe = Stripe(process.env.STRIPE_SECRET);

const app = express();
const port = process.env.PORT || 5000;
// const stripe = require('stripe')(process.env.STRIPE_SECRET);
// const crypto = require('crypto');

// ================= MIDDLEWARE =================

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174", "https://onedrop-clientside.netlify.app/",
      "https://one-drop-client-side-9tzj.vercel.app/",],
    credentials: true,
  })
);

app.use(express.json());

// ================= MONGODB =================

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@onedrop.smlct6u.mongodb.net/?retryWrites=true&w=majority`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
  },
});

async function run() {
  try {
    const db = client.db("oneDrop");

    const usersCollection = db.collection("users");
    const donationRequestsCollection =
      db.collection("donationRequests");

    console.log("✅ MongoDB Connected");

    // ==========================================
    // USERS API
    // ==========================================

    app.get("/users", async (req, res) => {
      const result = await usersCollection.find().toArray();
      res.send(result);
    });

    app.get("/users/:email", async (req, res) => {
      try {
        const email = req.params.email;

        const result = await usersCollection.findOne({
          email,
        });

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Failed to fetch user",
        });
      }
    });

    app.post("/users", async (req, res) => {
      try {
        const user = req.body;

        const existingUser = await usersCollection.findOne({
          email: user.email,
        });

        if (existingUser) {
          return res.send({
            message: "User already exists",
          });
        }

        const result = await usersCollection.insertOne(user);

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Failed to save user",
        });
      }
    });

    app.put("/users/:email", async (req, res) => {
      try {
        const email = req.params.email;
        const updatedData = req.body;

        const result = await usersCollection.updateOne(
          { email },
          {
            $set: updatedData,
          }
        );

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Update Failed",
        });
      }
    });

    app.delete("/users/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const result = await usersCollection.deleteOne({
          _id: new ObjectId(id),
        });

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Delete Failed",
        });
      }
    });

    // ==========================================
    // DONATION REQUESTS API
    // ==========================================

    app.post("/requests", async (req, res) => {
      try {
        const requestData = {
          ...req.body,
          createdAt: new Date(),
        };

        const result =
          await donationRequestsCollection.insertOne(
            requestData
          );

        res.status(201).send(result);
      } catch (error) {
        console.log(error);

        res.status(500).send({
          message: "Failed to create request",
        });
      }
    });

    app.get("/requests", async (req, res) => {
      const result =
        await donationRequestsCollection.find().toArray();

      res.send(result);
    });

    app.get("/requests/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const result =
          await donationRequestsCollection.findOne({
            _id: new ObjectId(id),
          });

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Request not found",
        });
      }
    });

    // Logged in user's requests

    app.get("/my-requests/:email", async (req, res) => {
      try {
        const email = req.params.email;

        const result =
          await donationRequestsCollection
            .find({
              requesterEmail: email,
            })
            .sort({ createdAt: -1 })
            .toArray();

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Failed to fetch requests",
        });
      }
    });

    // Update Request

    app.put("/requests/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const data = req.body;

        const result =
          await donationRequestsCollection.updateOne(
            {
              _id: new ObjectId(id),
            },
            {
              $set: data,
            }
          );

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Update Failed",
        });
      }
    });

    // const Stripe = require("stripe");
// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// app.post("/create-payment-intent", async (req, res) => {
//   try {
//     const { amount } = req.body;

//     const paymentIntent = await stripe.paymentIntents.create({
//       amount: amount * 100, // paisa
//       currency: "usd",
//       automatic_payment_methods: {
//         enabled: true,
//       },
//     });

//     res.send({
//       clientSecret: paymentIntent.client_secret,
//     });
//   } catch (err) {
//     res.status(500).send({ error: err.message });
//   }
// });


// const Stripe = require("stripe");
// const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// Stripe Checkout Session
app.post("/create-payment-checkout", async (req, res) => {
  try {
    const { amount, donorName, donorEmail } = req.body;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],

      line_items: [
        {
          price_data: {
            currency: "bdt",
            unit_amount: Number(amount) * 100,
            product_data: {
              name: "OneDrop Donation",
            },
          },
          quantity: 1,
        },
      ],

      mode: "payment",

      customer_email: donorEmail,

      metadata: {
        donorName,
      },

      success_url:
        "http://localhost:5173/success",

      cancel_url:
        "http://localhost:5173/funding",
    });

    res.send({
      url: session.url,
    });
  } catch (error) {
    console.log(error);

    res.status(500).send({
      error: error.message,
    });
  }
});

    // Delete Request

    app.delete("/requests/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const result =
          await donationRequestsCollection.deleteOne({
            _id: new ObjectId(id),
          });

        res.send(result);
      } catch (error) {
        res.status(500).send({
          message: "Delete Failed",
        });
      }
    });
  } catch (error) {
    console.log(error);
  }
}

run().catch(console.dir);

// ==========================================

app.get("/", (req, res) => {
  res.send("🚀 OneDrop Server Running");
});

app.listen(port, () => {
  console.log(`🚀 Server Running On Port ${port}`);
});