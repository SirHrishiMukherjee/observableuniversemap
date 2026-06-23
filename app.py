from flask import Flask, render_template

app = Flask(__name__)

@app.route("/")
def index():
    # Put your map file in /static and set the name here.
    map_filename = "worldmap.jpg"
    return render_template("index.html", map_filename=map_filename)

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
