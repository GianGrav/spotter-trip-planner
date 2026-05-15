import dataclasses
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .serializers import TripRequestSerializer
from geo.nominatim import geocode
from geo.osrm import get_route
from hos.engine import plan_trip


class TripPlanView(APIView):
    def post(self, request):
        ser = TripRequestSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

        data = ser.validated_data
        current_loc = data["current_location"]
        pickup_loc = data["pickup_location"]
        dropoff_loc = data["dropoff_location"]
        cycle_hours = data["cycle_hours_used"]

        try:
            current_coords = geocode(current_loc)
            pickup_coords = geocode(pickup_loc)
            dropoff_coords = geocode(dropoff_loc)
        except ValueError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response(
                {"error": "Geocoding service unavailable. Check location names."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        try:
            leg1 = get_route(current_coords, pickup_coords)
            leg2 = get_route(pickup_coords, dropoff_coords)
        except Exception:
            return Response(
                {"error": "Routing service unavailable. Try again in a moment."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        miles_to_pickup = leg1["distance_miles"]
        miles_to_dropoff = leg2["distance_miles"]

        events, daily_logs, hos_remaining = plan_trip(
            current_location=current_loc,
            pickup_location=pickup_loc,
            dropoff_location=dropoff_loc,
            miles_to_pickup=miles_to_pickup,
            miles_to_dropoff=miles_to_dropoff,
            cycle_hours_used=cycle_hours,
        )

        # Combine route geometries for the map
        route_coords = leg1["geometry"] + leg2["geometry"]

        return Response({
            "events": [dataclasses.asdict(e) for e in events],
            "route": {
                "coordinates": route_coords,
                "waypoints": [
                    {"lat": current_coords[0], "lon": current_coords[1], "label": current_loc},
                    {"lat": pickup_coords[0], "lon": pickup_coords[1], "label": pickup_loc},
                    {"lat": dropoff_coords[0], "lon": dropoff_coords[1], "label": dropoff_loc},
                ],
            },
            "daily_logs": daily_logs,
            "hos_remaining": hos_remaining,
            "total_miles": round(miles_to_pickup + miles_to_dropoff, 1),
            "estimated_duration_hours": round(
                max((e.end for e in events), default=0.0), 2
            ),
        })
